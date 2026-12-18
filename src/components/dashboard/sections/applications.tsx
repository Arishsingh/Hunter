"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Briefcase, Check, Copy, History, Lock, Send, ShieldCheck, Trash2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, Btn, Empty, ErrorNote, fmtDay, inputCls, Loading, SectionHeader, send, STAGE_LABEL, StageBadge, useApi, useNav } from "../client";
import type { Fact } from "./facts";

type Stage = "draft" | "ready" | "approved" | "sent" | "interview" | "offer" | "rejected" | "withdrawn";
type AppItem = { id: number; job_id: number; stage: Stage; company: string; title: string; closes_on: string | null; updated_at: string; sent_at: string | null };
type AppDetail = AppItem & {
  resume: string;
  answers: string;
  approved_at: string | null;
  approvedTextIntact: boolean;
  history: { id: number; from_stage: Stage | null; to_stage: Stage; note: string; at: string }[];
};

/** Must match NEXT in src/lib/hunter/applications.ts. */
const NEXT: Record<Stage, Stage[]> = {
  draft: ["ready", "withdrawn"],
  ready: ["draft", "approved", "withdrawn"],
  approved: ["ready", "sent", "withdrawn"],
  sent: ["interview", "offer", "rejected", "withdrawn"],
  interview: ["offer", "rejected", "withdrawn"],
  offer: [],
  rejected: [],
  withdrawn: ["draft"],
};

const MOVE_LABEL: Partial<Record<Stage, string>> = {
  draft: "Back to draft",
  ready: "Mark ready",
  approved: "Approve this exact text",
  sent: "I sent it",
  interview: "Got an interview",
  offer: "Got an offer",
  rejected: "Rejected",
  withdrawn: "Withdraw",
};

const COLUMNS: { id: string; label: string; stages: Stage[] }[] = [
  { id: "prep", label: "Preparing", stages: ["draft", "ready"] },
  { id: "approved", label: "Approved", stages: ["approved"] },
  { id: "out", label: "Sent", stages: ["sent", "interview"] },
  { id: "done", label: "Closed", stages: ["offer", "rejected", "withdrawn"] },
];

export function ApplicationsSection() {
  const nav = useNav();
  const list = useApi<AppItem[]>("/api/applications");

  if (nav.id != null) return <ApplicationEditor key={nav.id} id={nav.id} onChanged={list.reload} />;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SectionHeader title="Applications" sub="Write it, approve the exact text, send it yourself. Hunter never sends anything for you.">
        <Btn variant="light" onClick={() => nav.go("jobs")}>
          <Briefcase className="size-4" /> Start from a job
        </Btn>
      </SectionHeader>

      {list.error ? (
        <ErrorNote text={list.error} retry={list.reload} />
      ) : list.loading ? (
        <Loading />
      ) : !list.data!.length ? (
        <Empty icon={<Send className="size-5" />} title="No applications yet" text="Open a job you've saved and press Start application. It shows up here as a draft.">
          <Btn onClick={() => nav.go("jobs")}>Go to jobs</Btn>
        </Empty>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto border-t border-zinc-100 p-4 sm:p-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const items = list.data!.filter((a) => col.stages.includes(a.stage));
              return (
                <section key={col.id} className="flex min-w-0 flex-col rounded-2xl bg-zinc-50 p-2.5" data-testid={`column-${col.id}`}>
                  <h2 className="flex items-center justify-between px-2 pt-1 pb-2.5 text-[12.5px] font-medium text-zinc-600">
                    {col.label}
                    <span className="rounded-full bg-white px-2 text-[11.5px] text-zinc-500 ring-1 ring-zinc-200">{items.length}</span>
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {items.map((a) => (
                      <li key={a.id}>
                        <button type="button" onClick={() => nav.go("applications", a.id)} className="flex w-full flex-col gap-1.5 rounded-xl bg-white p-3 text-left ring-1 ring-zinc-200/70 hover:ring-zinc-300">
                          <span className="truncate text-[13.5px] font-medium text-zinc-950">{a.title}</span>
                          <span className="truncate text-[12.5px] text-zinc-500">{a.company}</span>
                          <span className="flex items-center gap-2">
                            <StageBadge stage={a.stage} />
                            <span className="ml-auto text-[11.5px] text-zinc-400">{ago(a.updated_at)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                    {!items.length && <li className="px-2 py-4 text-center text-[12px] text-zinc-400">Nothing here</li>}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ApplicationEditor({ id, onChanged }: { id: number; onChanged: () => void }) {
  const nav = useNav();
  const app = useApi<AppDetail>(`/api/applications/${id}`);
  const facts = useApi<Fact[]>("/api/facts");
  const [text, setText] = useState<{ resume: string; answers: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (app.error?.includes("not found")) nav.go("applications");
  }, [app.error, nav]);

  if (app.error) return <ErrorNote text={app.error} retry={app.reload} />;
  if (app.loading || !app.data) return <Loading />;
  const a = app.data;
  const editable = ["draft", "ready", "approved", "withdrawn"].includes(a.stage);
  const resume = text?.resume ?? a.resume;
  const answers = text?.answers ?? a.answers;
  const dirty = resume !== a.resume || answers !== a.answers;

  const run = async (fn: () => Promise<AppDetail>, ok?: string) => {
    setBusy(true);
    try {
      app.set(await fn());
      setText(null);
      onChanged();
      if (ok) toast.success(ok);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const save = () => run(() => send("PATCH", `/api/applications/${id}`, { resume, answers }), a.stage === "approved" ? "Saved. The text changed, so it needs approving again." : "Saved");

  const move = (stage: Stage) => {
    if (dirty) return toast.error("Save your changes first");
    let note = "";
    if (stage === "withdrawn" && !confirm("Withdraw this application?")) return;
    if (stage === "sent") note = prompt("Where did you send it? (optional)", "") ?? "";
    run(() => send("POST", `/api/applications/${id}/stage`, { stage, note }), `Moved to ${STAGE_LABEL[stage]}`);
  };

  const remove = async () => {
    if (!confirm("Delete this application? The job stays saved.")) return;
    setBusy(true);
    try {
      await send("DELETE", `/api/applications/${id}`);
      onChanged();
      toast.success("Application deleted");
      nav.go("applications");
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText([resume, answers].filter(Boolean).join("\n\n"));
    toast.success("Copied. Paste it into their form.");
  };

  const moves = NEXT[a.stage];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
      <div className="border-b border-zinc-100 px-5 pt-5 pb-4 sm:px-8">
        <button type="button" onClick={() => nav.go("applications")} className="mb-3 inline-flex items-center gap-1 text-[12.5px] text-zinc-500 hover:text-zinc-900">
          <ArrowLeft className="size-3.5" /> All applications
        </button>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-[19px] font-medium tracking-[-0.01em] text-zinc-950">{a.title}</h1>
            <p className="mt-0.5 text-[14px] text-zinc-600">
              {a.company}
              {a.closes_on && <span className="text-zinc-400"> · closes {fmtDay(a.closes_on)}</span>}
            </p>
          </div>
          <StageBadge stage={a.stage} className="text-[12.5px]" />
        </div>

        {/* stage progress */}
        <ol className="mt-5 flex items-center gap-1 overflow-x-auto text-[11.5px] [&::-webkit-scrollbar]:hidden">
          {(["draft", "ready", "approved", "sent", "interview", "offer"] as Stage[]).map((s, i, arr) => {
            const order = arr.indexOf(a.stage);
            const done = order >= 0 && i <= order;
            return (
              <li key={s} className="flex shrink-0 items-center gap-1">
                <span className={cn("flex items-center gap-1 rounded-full px-2.5 py-1", done ? "bg-[#2563eb] text-white" : "bg-zinc-100 text-zinc-500", s === a.stage && "ring-[3px] ring-[#2563eb]/20")}>
                  {done && i < order && <Check className="size-3" />}
                  {STAGE_LABEL[s]}
                </span>
                {i < arr.length - 1 && <span className="h-px w-3 bg-zinc-200" />}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid flex-1 gap-6 px-5 py-5 sm:px-8 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-5">
          {a.stage === "approved" && (
            <Note tone="blue" icon={<ShieldCheck className="size-4" />}>
              Approved {a.approved_at && ago(a.approved_at)}. This exact text is locked to your approval: editing it sends it back to Ready. Copy it, send it yourself, then press <b>I sent it</b>.
            </Note>
          )}
          {a.stage === "ready" && (
            <Note tone="amber" icon={<Lock className="size-4" />}>
              Read it through. When every line is true, press <b>Approve this exact text</b>.
            </Note>
          )}
          {!editable && (
            <Note tone="zinc" icon={<Lock className="size-4" />}>
              {a.sent_at ? `Sent ${fmtDay(a.sent_at)}.` : ""} {"This is the record of what you sent, so it can't be edited."}
            </Note>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-zinc-800">Resume lines for this job</span>
            <textarea
              className={cn(inputCls, "min-h-44 leading-relaxed")}
              value={resume}
              readOnly={!editable}
              maxLength={20000}
              onChange={(e) => setText({ resume: e.target.value, answers })}
              placeholder={"The bullet points you'll use for this role, e.g.\n• Led the redesign of …\n• Built a design system used by …"}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-zinc-800">Answers to their questions</span>
            <textarea
              className={cn(inputCls, "min-h-44 leading-relaxed")}
              value={answers}
              readOnly={!editable}
              maxLength={20000}
              onChange={(e) => setText({ resume, answers: e.target.value })}
              placeholder={"Their form's questions and your answers, e.g.\nNotice period: 4 weeks\nWhy us? …"}
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {editable && (
              <Btn onClick={save} disabled={busy || !dirty}>
                {busy ? "Saving…" : "Save"}
              </Btn>
            )}
            {dirty && (
              <Btn variant="ghost" onClick={() => setText(null)}>
                <Undo2 className="size-4" /> Discard changes
              </Btn>
            )}
            {(resume || answers) && (
              <Btn variant="light" onClick={copy}>
                <Copy className="size-4" /> Copy all
              </Btn>
            )}
          </div>

          {moves.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 p-4">
              <p className="mb-3 text-[12.5px] font-medium text-zinc-500">Next step</p>
              <div className="flex flex-wrap gap-2">
                {moves.map((s) => (
                  <Btn
                    key={s}
                    variant={s === "withdrawn" || s === "rejected" ? "light" : s === "draft" || (s === "ready" && a.stage === "approved") ? "ghost" : "blue"}
                    disabled={busy}
                    onClick={() => move(s)}
                    data-testid={`move-${s}`}
                  >
                    {MOVE_LABEL[s]}
                    {!["withdrawn", "rejected", "draft"].includes(s) && !(s === "ready" && a.stage === "approved") && <ArrowRight className="size-3.5" />}
                  </Btn>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="mb-3 flex items-center justify-between text-[12.5px] font-medium text-zinc-500">
              Your confirmed facts
              <button type="button" className="text-blue-600 hover:underline" onClick={() => nav.go("jobs", a.job_id)}>
                Fit check
              </button>
            </p>
            {facts.data?.filter((f) => f.confirmed).length ? (
              <ul className="flex max-h-72 flex-col gap-2 overflow-auto">
                {facts.data
                  .filter((f) => f.confirmed)
                  .map((f) => (
                    <li key={f.id} className="text-[12.5px]">
                      <span className="font-medium text-zinc-800">{f.label}: </span>
                      <span className="text-zinc-600">{f.value}</span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-zinc-500">
                None yet.{" "}
                <button type="button" className="font-medium text-blue-600 hover:underline" onClick={() => nav.go("facts")}>
                  Add your facts
                </button>{" "}
                so every line you write is backed by something true.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="mb-3 flex items-center gap-1.5 text-[12.5px] font-medium text-zinc-500">
              <History className="size-3.5" /> History
            </p>
            <ol className="flex flex-col gap-3" data-testid="history">
              {[...a.history].reverse().map((h) => (
                <li key={h.id} className="text-[12.5px]">
                  <p className="text-zinc-800">
                    {h.from_stage ? `${STAGE_LABEL[h.from_stage]} → ` : ""}
                    <b className="font-medium">{STAGE_LABEL[h.to_stage]}</b>
                  </p>
                  {h.note && <p className="text-zinc-500">{h.note}</p>}
                  <p className="text-[11.5px] text-zinc-400">{new Date(h.at).toLocaleString()}</p>
                </li>
              ))}
            </ol>
          </div>

          {!a.sent_at && (
            <Btn variant="danger" className="self-start" onClick={remove} disabled={busy}>
              <Trash2 className="size-4" /> Delete application
            </Btn>
          )}
        </aside>
      </div>
    </div>
  );
}

function Note({ tone, icon, children }: { tone: "blue" | "amber" | "zinc"; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-xl px-4 py-3 text-[13px] leading-relaxed",
        tone === "blue" && "bg-blue-50 text-blue-900",
        tone === "amber" && "bg-amber-50 text-amber-900",
        tone === "zinc" && "bg-zinc-100 text-zinc-700",
      )}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <p>{children}</p>
    </div>
  );
}
