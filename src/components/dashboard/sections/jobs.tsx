"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  CalendarClock,
  Check,
  CircleHelp,
  FileDown,
  Globe,
  Pencil,
  Send,
  Star,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ago, Btn, CompanyMark, Empty, ErrorNote, Field, fmtDay, inputCls, Loading, send, StageBadge, useApi, useLive, useNav } from "../client";
import type { Fact } from "./facts";

type Req = { id: number; text: string; status: "unknown" | "met" | "gap"; fact_id: number | null };
export type JobItem = {
  id: number;
  company: string;
  title: string;
  url: string;
  location: string;
  salary: string;
  source: string;
  closes_on: string | null;
  posting: string;
  notes: string;
  status: "saved" | "applying" | "archived";
  starred: number;
  updated_at: string;
  req_total: number;
  req_met: number;
  req_gap: number;
  stage: string | null;
};
type JobDetail = Omit<JobItem, "req_total" | "req_met" | "req_gap" | "stage"> & { requirements: Req[]; application: { id: number; stage: string } | null };

const TABS = [
  { id: "active", label: "Active" },
  { id: "saved", label: "Saved" },
  { id: "applying", label: "Applying" },
  { id: "starred", label: "Starred" },
  { id: "archived", label: "Archived" },
] as const;

export const EMPTY_FORM = { company: "", title: "", url: "", location: "", salary: "", source: "", closes_on: "", posting: "", notes: "" };
export type JobFormValue = typeof EMPTY_FORM & { id?: number };

const card = "rounded-[22px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04]";

/** Jobs, laid out like a mail client: job cards on the left, the open job as one big card. */
export function JobsSection({ query, onNewJob }: { query: string; onNewJob: () => void }) {
  const nav = useNav();
  const list = useLive<JobItem[]>("/api/jobs");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("active");
  const [form, setForm] = useState<JobFormValue | null>(null);

  const jobs = (list.data ?? []).filter((j) => {
    if (tab === "active" && j.status === "archived") return false;
    if ((tab === "saved" || tab === "applying" || tab === "archived") && j.status !== tab) return false;
    if (tab === "starred" && !j.starred) return false;
    const s = query.trim().toLowerCase();
    return !s || `${j.company} ${j.title} ${j.location}`.toLowerCase().includes(s);
  });
  // on wide screens a job is always open, like an inbox
  const shown = nav.id ?? jobs[0]?.id ?? null;

  if (list.error)
    return (
      <div className={cn(card, "flex-1")}>
        <ErrorNote text={list.error} retry={list.reload} />
      </div>
    );
  if (list.loading)
    return (
      <div className={cn(card, "flex-1")}>
        <Loading />
      </div>
    );
  if (!list.data!.length)
    return (
      <div className={cn(card, "flex flex-1")}>
        <Empty icon={<Briefcase className="size-5" />} title="No jobs yet" text="Paste a job's link and posting. Hunter pulls out the requirements so you can check your fit, one by one.">
          <Btn onClick={onNewJob}>Add your first job</Btn>
        </Empty>
      </div>
    );

  return (
    <div className="flex min-h-0 flex-1 gap-3">
      {/* job cards */}
      <div className={cn("flex min-h-0 w-full shrink-0 flex-col gap-3 md:w-[300px]", nav.id != null && "max-md:hidden")}>
        <div className={cn(card, "flex gap-0.5 overflow-x-auto rounded-full p-1 [&::-webkit-scrollbar]:hidden")} role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("h-8 shrink-0 flex-1 rounded-full px-2 text-[11.5px] font-medium", tab === t.id ? "bg-[#2563eb] text-white" : "text-zinc-600 hover:bg-zinc-100")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 pt-0.5 pb-1">
          {jobs.length === 0 && <li className={cn(card, "px-4 py-10 text-center text-[13px] text-zinc-400")}>{query ? "No jobs match your search." : "Nothing here."}</li>}
          {jobs.map((j) => (
            <li key={j.id}>
              <JobCard j={j} active={shown === j.id} onOpen={() => nav.go("jobs", j.id)} />
            </li>
          ))}
        </ul>
      </div>

      {/* the open job */}
      <div className={cn(card, "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[26px]", nav.id == null && "max-md:hidden")}>
        {shown == null ? (
          <Empty icon={<Briefcase className="size-5" />} title="Nothing to show" text="No jobs in this list." />
        ) : (
          <JobDetailView key={shown} id={shown} onEdit={(f) => setForm(f)} />
        )}
      </div>

      <JobForm form={form} setForm={setForm} onSaved={(id) => nav.go("jobs", id)} />
    </div>
  );
}

function JobCard({ j, active, onOpen }: { j: JobItem; active: boolean; onOpen: () => void }) {
  const pct = j.req_total ? Math.round((j.req_met / j.req_total) * 100) : 0;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={active ? "true" : undefined}
      className={cn(card, "flex w-full flex-col p-4 text-left transition-shadow hover:shadow-[0_6px_20px_-8px_rgba(16,24,40,0.18)]", active && "md:shadow-[0_10px_28px_-14px_rgba(37,99,235,0.55)] md:ring-2 md:ring-[#2563eb]")}
    >
      <span className="flex items-start gap-2.5">
        <CompanyMark name={j.company} className="size-9 text-[14px]" />
        <span className="min-w-0 flex-1 text-[12.5px] leading-tight text-zinc-500">
          <span className="block truncate">{j.company}</span>
          <span className="block truncate">{j.location || j.source || "Location not set"}</span>
        </span>
        <span className="grid size-7 shrink-0 place-items-center rounded-full text-zinc-700">
          {j.starred ? <Star className="size-3.5 fill-amber-400 text-amber-400" /> : <ArrowUpRight className="size-4" />}
        </span>
      </span>
      <span className="mt-3 block text-[15px] font-semibold tracking-[-0.01em] text-zinc-950">{j.title}</span>
      <span className="mt-0.5 block text-[11.5px] text-zinc-400">
        {[j.salary, j.closes_on && `closes ${fmtDay(j.closes_on)}`].filter(Boolean).join(" · ") || `Saved ${ago(j.updated_at)}`}
      </span>
      {(j.stage || j.status === "archived") && (
        <span className="mt-2.5 flex">{j.stage ? <StageBadge stage={j.stage} /> : <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11.5px] text-zinc-500">Archived</span>}</span>
      )}
      {j.req_total > 0 && (
        <span className="mt-3 block" title={`${j.req_met} of ${j.req_total} requirements met`}>
          <span className="block h-[18px] overflow-hidden rounded-full bg-zinc-100">
            <span className="block h-full rounded-full bg-[repeating-linear-gradient(135deg,#86efac_0_6px,#bbf7d0_6px_12px)]" style={{ width: `${pct ? Math.max(pct, 6) : 0}%` }} />
          </span>
          <span className="mt-1.5 flex justify-between text-[11px] text-zinc-400">
            <span>
              {j.req_met}/{j.req_total} met
            </span>
            {j.req_gap > 0 && (
              <span className="text-red-500">
                {j.req_gap} gap{j.req_gap > 1 ? "s" : ""}
              </span>
            )}
          </span>
        </span>
      )}
    </button>
  );
}

export function JobForm({ form, setForm, onSaved }: { form: JobFormValue | null; setForm: (f: JobFormValue | null) => void; onSaved: (id: number) => void }) {
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => form && setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    if (!form) return;
    setBusy(true);
    try {
      const { id, ...body } = form;
      const job = id ? await send<{ id: number }>("PATCH", `/api/jobs/${id}`, body) : await send<{ id: number; requirements: unknown[] }>("POST", "/api/jobs", body);
      const found = "requirements" in job && !id ? (job.requirements as unknown[]).length : 0;
      toast.success(id ? "Job updated" : found ? `Job saved. ${found} requirements found in the posting.` : "Job saved");
      setForm(null);
      onSaved(job.id);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form?.id ? "Edit job" : "New job"}</DialogTitle>
          <DialogDescription>Paste the posting too: its bullet points become the requirements you check.</DialogDescription>
        </DialogHeader>
        {form && (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <Field label="Job title">
              <input className={inputCls} required maxLength={160} value={form.title} onChange={set("title")} placeholder="Senior Product Designer" autoFocus />
            </Field>
            <Field label="Company">
              <input className={inputCls} required maxLength={120} value={form.company} onChange={set("company")} placeholder="Fernway Studio" />
            </Field>
            <Field label="Link to the posting" className="sm:col-span-2">
              <input className={inputCls} type="url" value={form.url} onChange={set("url")} placeholder="https://…" />
            </Field>
            <Field label="Location">
              <input className={inputCls} maxLength={120} value={form.location} onChange={set("location")} placeholder="Remote, EU" />
            </Field>
            <Field label="Salary">
              <input className={inputCls} maxLength={80} value={form.salary} onChange={set("salary")} placeholder="€78–92k" />
            </Field>
            <Field label="Closing date">
              <input className={inputCls} type="date" value={form.closes_on} onChange={set("closes_on")} />
            </Field>
            <Field label="Where you found it">
              <input className={inputCls} maxLength={80} value={form.source} onChange={set("source")} placeholder="LinkedIn, careers page…" />
            </Field>
            <Field label="The posting" hint="Paste the whole thing. Lines starting with -, •, * or 1. become requirements." className="sm:col-span-2">
              <textarea className={cn(inputCls, "min-h-40 font-mono text-[12.5px]")} maxLength={30000} value={form.posting} onChange={set("posting")} />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <textarea className={cn(inputCls, "min-h-16")} maxLength={5000} value={form.notes} onChange={set("notes")} />
            </Field>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Btn variant="ghost" onClick={() => setForm(null)}>
                Cancel
              </Btn>
              <Btn type="submit" disabled={busy}>
                {busy ? "Saving…" : form.id ? "Save changes" : "Save job"}
              </Btn>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function JobDetailView({ id, onEdit }: { id: number; onEdit: (f: JobFormValue) => void }) {
  const nav = useNav();
  const job = useLive<JobDetail>(`/api/jobs/${id}`);
  const facts = useApi<Fact[]>("/api/facts");
  const [newReq, setNewReq] = useState("");
  const [busy, setBusy] = useState(false);

  // a job that no longer exists (deleted elsewhere): back to the list
  useEffect(() => {
    if (job.error?.includes("not found")) nav.go("jobs");
  }, [job.error, nav]);

  if (job.error) return <ErrorNote text={job.error} retry={job.reload} />;
  if (job.loading || !job.data) return <Loading />;
  const j = job.data;

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      const out = await fn();
      if (out && typeof out === "object" && "requirements" in out) job.set(out as JobDetail);
      else if (out && typeof out === "object" && "job" in out) job.set((out as { job: JobDetail }).job);
      if (ok) toast.success(ok);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const patch = (body: Record<string, unknown>, ok?: string) => act(() => send("PATCH", `/api/jobs/${id}`, body), ok);
  const met = j.requirements.filter((r) => r.status === "met").length;
  const gaps = j.requirements.filter((r) => r.status === "gap").length;
  const confirmedFacts = (facts.data ?? []).filter((f) => f.confirmed);

  const startApplication = async () => {
    setBusy(true);
    try {
      const app = await send<{ id: number }>("POST", "/api/applications", { job_id: id });
      nav.go("applications", app.id);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  };

  const addReq = () => {
    if (!newReq.trim()) return;
    act(async () => {
      const out = await send("POST", `/api/jobs/${id}/requirements`, { text: newReq });
      setNewReq("");
      return out;
    });
  };

  const details = [
    j.salary && { icon: Wallet, label: "Salary", value: j.salary },
    j.closes_on && { icon: CalendarClock, label: "Closes", value: fmtDay(j.closes_on) },
    j.source && { icon: Globe, label: "Found on", value: j.source },
  ].filter(Boolean) as { icon: typeof Wallet; label: string; value: string }[];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* top line, like the mail's "Mark as spam … date" */}
        <div className="flex items-center gap-2 px-5 pt-4 text-[12.5px] text-zinc-500 sm:px-6">
          <button type="button" onClick={() => nav.go("jobs")} className="mr-1 grid size-7 place-items-center rounded-full hover:bg-zinc-100 md:hidden" aria-label="All jobs">
            <ArrowLeft className="size-4" />
          </button>
          {j.status === "archived" ? (
            <button type="button" disabled={busy} onClick={() => patch({ status: j.application ? "applying" : "saved" }, "Job restored")} className="flex items-center gap-1.5 hover:text-zinc-900">
              <ArchiveRestore className="size-3.5" /> Restore
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => patch({ status: "archived" }, "Job archived")} className="flex items-center gap-1.5 hover:text-zinc-900">
              <Archive className="size-3.5" /> Archive
            </button>
          )}
          <span className="ml-auto">Updated {ago(j.updated_at)}</span>
          {j.url && (
            <a href={j.url} target="_blank" rel="noopener noreferrer" aria-label="Open the posting" title="Open the posting" className="grid size-7 place-items-center rounded-full text-zinc-700 hover:bg-zinc-100">
              <ArrowUpRight className="size-4" />
            </a>
          )}
        </div>

        {/* who */}
        <div className="flex flex-col items-center px-6 pt-4 text-center">
          <span className="relative">
            <CompanyMark name={j.company} className="size-[76px] text-[28px]" />
            <span className="absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full bg-[#2563eb] text-white ring-[3px] ring-white">
              <Briefcase className="size-3" />
            </span>
          </span>
          <h2 className="mt-3 text-[17px] font-semibold tracking-[-0.01em] text-zinc-950">{j.title}</h2>
          <p className="mt-0.5 text-[12.5px] text-zinc-500">
            {j.company}
            {j.location && ` · ${j.location}`}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {j.application ? (
              <button
                type="button"
                onClick={() => nav.go("applications", j.application!.id)}
                className="flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium text-zinc-800 ring-1 ring-zinc-200 hover:bg-zinc-50"
              >
                <Send className="size-3.5" /> Open application <StageBadge stage={j.application.stage} />
              </button>
            ) : (
              <button
                type="button"
                onClick={startApplication}
                disabled={busy}
                className="flex h-9 items-center gap-2 rounded-full bg-[#2563eb] px-4 text-[13px] font-medium text-white shadow-[0_6px_16px_-8px_rgba(37,99,235,0.7)] hover:bg-[#1d4ed8] disabled:opacity-50"
              >
                <Send className="size-3.5" /> Start application
              </button>
            )}
            <RoundBtn label={j.starred ? "Unstar" : "Star"} onClick={() => patch({ starred: !j.starred })} disabled={busy}>
              <Star className={cn("size-4", j.starred && "fill-amber-400 text-amber-400")} />
            </RoundBtn>
            <RoundBtn
              label="Edit"
              onClick={() => onEdit({ id: j.id, company: j.company, title: j.title, url: j.url, location: j.location, salary: j.salary, source: j.source, closes_on: j.closes_on ?? "", posting: j.posting, notes: j.notes })}
            >
              <Pencil className="size-4" />
            </RoundBtn>
            {j.posting && (
              <RoundBtn
                label="Find requirements in the posting"
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    const out = await send<{ added: number; job: JobDetail }>("POST", `/api/jobs/${id}/requirements`, { import: true });
                    toast.message(out.added ? `${out.added} requirement${out.added > 1 ? "s" : ""} added from the posting` : "No new bullet points in the posting");
                    return out;
                  })
                }
              >
                <FileDown className="size-4" />
              </RoundBtn>
            )}
            <RoundBtn
              label="Delete"
              danger
              disabled={busy}
              onClick={() => {
                if (!confirm(`Delete ${j.title} at ${j.company}? Its requirements${j.application ? " and application" : ""} go too.`)) return;
                act(async () => {
                  await send("DELETE", `/api/jobs/${id}`);
                  nav.go("jobs");
                }, "Job deleted");
              }}
            >
              <Trash2 className="size-4" />
            </RoundBtn>
          </div>
        </div>

        {/* body: the fit check */}
        <section className="px-5 pt-7 pb-4 sm:px-9">
          <div className="mb-3 flex flex-wrap items-baseline gap-2">
            <h3 className="text-[14px] font-medium text-zinc-950">Fit check</h3>
            <span className="text-[12.5px] text-zinc-500">
              {j.requirements.length ? `${met} of ${j.requirements.length} met${gaps ? `, ${gaps} gap${gaps > 1 ? "s" : ""}` : ""}` : "No requirements yet. Add them below, or paste the posting."}
            </span>
          </div>

          {j.requirements.length > 0 && (
            <div className="mb-4 flex h-1.5 overflow-hidden rounded-full bg-zinc-100">
              <div className="bg-emerald-500" style={{ width: `${(met / j.requirements.length) * 100}%` }} />
              <div className="bg-red-400" style={{ width: `${(gaps / j.requirements.length) * 100}%` }} />
            </div>
          )}

          <ul className="flex flex-col gap-2">
            {j.requirements.map((r) => (
              <li key={r.id} className={cn("rounded-2xl px-4 py-3", r.status === "met" ? "bg-emerald-50/70" : r.status === "gap" ? "bg-red-50/70" : "bg-zinc-50")} data-testid="requirement">
                <div className="flex items-start gap-2">
                  <p className="min-w-0 flex-1 text-[13.5px] text-zinc-800">{r.text}</p>
                  <button
                    type="button"
                    aria-label="Remove requirement"
                    onClick={() => act(() => send("DELETE", `/api/requirements/${r.id}`))}
                    className="grid size-6 shrink-0 place-items-center rounded-full text-zinc-400 hover:bg-white hover:text-zinc-700"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <div className="flex rounded-full bg-white p-0.5 ring-1 ring-zinc-200" role="group" aria-label="Do you meet it?">
                    {(["met", "gap", "unknown"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={r.status === s}
                        onClick={() => act(() => send("PATCH", `/api/requirements/${r.id}`, { status: s }))}
                        className={cn(
                          "flex h-6 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium",
                          r.status === s ? (s === "met" ? "bg-emerald-600 text-white" : s === "gap" ? "bg-red-500 text-white" : "bg-zinc-200 text-zinc-800") : "text-zinc-500 hover:text-zinc-900",
                        )}
                      >
                        {s === "met" ? <Check className="size-3" /> : s === "gap" ? <X className="size-3" /> : <CircleHelp className="size-3" />}
                        {s === "met" ? "I meet it" : s === "gap" ? "Gap" : "Not sure"}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Backed by fact"
                    className="h-7 max-w-full min-w-0 flex-1 rounded-full border border-zinc-200 bg-white px-2.5 text-[12px] text-zinc-700 max-sm:basis-full sm:max-w-[280px]"
                    value={r.fact_id ?? ""}
                    onChange={(e) => act(() => send("PATCH", `/api/requirements/${r.id}`, { fact_id: e.target.value ? Number(e.target.value) : null }))}
                  >
                    <option value="">{confirmedFacts.length ? "Backed by which fact?" : "No confirmed facts yet"}</option>
                    {confirmedFacts.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}: {f.value.slice(0, 60)}
                      </option>
                    ))}
                  </select>
                </div>
              </li>
            ))}
          </ul>

          {!confirmedFacts.length && !facts.loading && (
            <p className="mt-3 text-[12.5px] text-zinc-500">
              Tip: add your facts in{" "}
              <button type="button" className="font-medium text-zinc-900 underline underline-offset-2" onClick={() => nav.go("facts")}>
                Your facts
              </button>{" "}
              to back each requirement with evidence.
            </p>
          )}

          {j.notes && <p className="mt-6 text-[13.5px] leading-relaxed whitespace-pre-wrap text-zinc-700">{j.notes}</p>}

          {/* details, like the mail's attachments */}
          {details.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {details.map((d) => (
                <div key={d.label} className="flex min-w-[150px] items-center justify-between gap-6 rounded-2xl bg-zinc-50 px-4 py-2.5">
                  <span>
                    <span className="block text-[12.5px] font-medium text-zinc-900">{d.value}</span>
                    <span className="block text-[11px] text-zinc-400">{d.label}</span>
                  </span>
                  <d.icon className="size-4 text-zinc-500" />
                </div>
              ))}
            </div>
          )}

          {j.posting && (
            <details className="mt-6">
              <summary className="cursor-pointer text-[13px] font-medium text-zinc-700">The full posting</summary>
              <pre className="mt-3 rounded-2xl bg-zinc-50 p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-zinc-700">{j.posting}</pre>
            </details>
          )}
        </section>
      </div>

      {/* composer, like the mail's reply box */}
      <form
        className="m-3 mt-0 rounded-[20px] bg-zinc-50 p-3 ring-1 ring-zinc-100 transition-shadow focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.08)] focus-within:ring-[#2563eb]/30 sm:m-4 sm:mt-0"
        onSubmit={(e) => {
          e.preventDefault();
          addReq();
        }}
      >
        <input
          className="w-full bg-transparent px-1.5 pt-1 pb-4 text-[13.5px] text-zinc-900 outline-none placeholder:text-zinc-500"
          maxLength={400}
          placeholder="Add a requirement from the posting"
          value={newReq}
          onChange={(e) => setNewReq(e.target.value)}
          aria-label="New requirement"
        />
        <div className="flex items-center gap-1 text-zinc-500">
          <span className="px-1.5 text-[11.5px]">Then mark whether you meet it</span>
          <button type="submit" aria-label="Add requirement" disabled={busy || !newReq.trim()} className="ml-auto grid size-8 place-items-center rounded-full bg-[#2563eb] text-white disabled:opacity-40">
            <ArrowUp className="size-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

function RoundBtn({ label, children, danger, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cn(
        "grid size-9 place-items-center rounded-full text-zinc-600 ring-1 ring-zinc-200 disabled:opacity-50",
        danger ? "hover:bg-red-50 hover:text-red-600 hover:ring-red-200" : "hover:bg-zinc-50 hover:text-zinc-950",
      )}
    >
      {children}
    </button>
  );
}
