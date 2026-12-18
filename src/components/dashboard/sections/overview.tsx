"use client";

import { ArrowRight, BadgeCheck, Briefcase, CalendarClock, CheckCircle2, ClipboardCheck, PenLine, Send, ShieldCheck, TimerReset } from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, Btn, CompanyMark, ErrorNote, fmtWhen, Loading, StageBadge, STAGE_LABEL, useLive, useNav } from "../client";
import type { JobItem } from "./jobs";
import { KIND_LABEL, KIND_TONE, type Kind } from "../events";

type Needs = { kind: "prepare" | "approve" | "send" | "closing" | "check" | "followup"; title: string; detail: string; jobId: number | null; appId: number | null };
type Overview = {
  counts: { jobs: number; starred: number; facts: number; unconfirmed: number };
  stages: Partial<Record<string, number>>;
  needs: Needs[];
  upcoming: { id: number; title: string; kind: Kind; starts_at: string; ends_at: string; company: string | null }[];
};

const NEED_ICON = { prepare: PenLine, approve: ShieldCheck, send: Send, closing: TimerReset, check: ClipboardCheck, followup: CalendarClock };

export function OverviewSection({ firstName }: { firstName: string }) {
  const nav = useNav();
  const o = useLive<Overview>("/api/overview");
  const jobs = useLive<JobItem[]>("/api/jobs");

  if (o.error) return <ErrorNote text={o.error} retry={o.reload} />;
  if (o.loading || !o.data) return <Loading />;
  const { counts, stages, needs, upcoming } = o.data;
  const n = (s: string) => stages[s] ?? 0;
  const inProgress = n("draft") + n("ready") + n("approved");
  const sent = n("sent") + n("interview") + n("offer") + n("rejected");
  const fresh = !counts.jobs && !counts.facts;

  const stats = [
    { label: "Jobs you're tracking", value: counts.jobs, sub: counts.starred ? `${counts.starred} starred` : "none starred", icon: Briefcase, go: "jobs", tone: "bg-[#2563eb]/10 text-[#2563eb]" },
    { label: "Applications in progress", value: inProgress, sub: `${n("approved")} approved, waiting to send`, icon: PenLine, go: "applications", tone: "bg-amber-50 text-amber-600" },
    { label: "Sent", value: sent, sub: n("interview") ? `${n("interview")} interviewing` : n("offer") ? `${n("offer")} offer${n("offer") > 1 ? "s" : ""}` : "no replies yet", icon: Send, go: "applications", tone: "bg-emerald-50 text-emerald-600" },
    { label: "Your facts", value: counts.facts, sub: counts.unconfirmed ? `${counts.unconfirmed} not confirmed` : "all confirmed", icon: BadgeCheck, go: "facts", tone: "bg-violet-50 text-violet-600" },
  ];

  const open = (x: Needs) => (x.appId ? nav.go("applications", x.appId) : x.jobId ? nav.go("jobs", x.jobId) : undefined);

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="px-5 pt-6 pb-2 sm:px-8">
        <h1 className="text-[clamp(1.3rem,2.2vw,1.6rem)] font-medium tracking-[-0.02em] text-zinc-950">Good to see you, {firstName}.</h1>
        <p className="mt-1 text-[13.5px] text-zinc-500">{needs.length ? `${needs.length} thing${needs.length > 1 ? "s" : ""} need${needs.length === 1 ? "s" : ""} you.` : fresh ? "Let's set up your hunt." : "Nothing needs you right now."}</p>
      </div>

      {fresh && (
        <div className="relative mx-5 mt-4 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#eef4ff] via-[#f5f8ff] to-white p-5 ring-1 ring-[#2563eb]/10 sm:mx-8 sm:p-6">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-[#2563eb]/10 blur-3xl" />
          <p className="relative text-[15px] font-medium text-zinc-950">Three steps to your first application</p>
          <p className="relative mt-1 text-[12.5px] text-zinc-500">About five minutes. You can come back to any step.</p>
          <ol className="relative mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { t: "Add your facts", d: "Work rights, experience, notice period: the true things every application is built from.", go: "facts" },
              { t: "Save a job", d: "Paste the link and posting. Its bullet points become requirements to check.", go: "jobs" },
              { t: "Start the application", d: "Write it, approve the exact text, send it yourself.", go: "applications" },
            ].map((s, i) => (
              <li key={s.t}>
                <button
                  type="button"
                  onClick={() => nav.go(s.go)}
                  className="group flex h-full w-full flex-col gap-1.5 rounded-2xl bg-white p-4 text-left shadow-[0_1px_2px_rgba(37,99,235,0.06)] ring-1 ring-[#2563eb]/10 transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(37,99,235,0.35)] hover:ring-[#2563eb]/25"
                >
                  <span className="flex items-center justify-between">
                    <span className="grid size-7 place-items-center rounded-full bg-[#2563eb] text-[12px] font-semibold text-white">{i + 1}</span>
                    <ArrowRight className="size-4 text-[#2563eb]/40 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2563eb]" />
                  </span>
                  <span className="mt-2 text-[14px] font-medium text-zinc-950">{s.t}</span>
                  <span className="text-[12.5px] leading-relaxed text-zinc-500">{s.d}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 px-5 pt-5 sm:px-8 xl:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => nav.go(s.go)}
            className="group flex flex-col gap-1 rounded-2xl border border-zinc-200/70 bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#2563eb]/20 hover:shadow-[0_12px_28px_-16px_rgba(37,99,235,0.45)]"
            data-testid="stat"
          >
            <span className="flex items-center justify-between">
              <span className={cn("grid size-9 place-items-center rounded-xl", s.tone)}>
                <s.icon className="size-[17px]" />
              </span>
              <ArrowRight className="size-4 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2563eb]" />
            </span>
            <span className="mt-3 text-[30px] leading-none font-medium tracking-[-0.03em] text-zinc-950 tabular-nums">{s.value}</span>
            <span className="mt-1 text-[12.5px] text-zinc-600">{s.label}</span>
            <span className="text-[11.5px] text-zinc-400">{s.sub}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 px-5 pt-5 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
        <Pipeline stages={stages} onOpen={() => nav.go("applications")} />
        <RecentJobs jobs={jobs.data ?? []} onOpen={(id) => nav.go("jobs", id)} onAll={() => nav.go("jobs")} />
      </div>

      <div className="grid gap-5 px-5 py-5 sm:px-8 lg:grid-cols-[1.3fr_1fr] xl:hidden">
        <section className="rounded-2xl border border-zinc-200/80 p-4 sm:p-5">
          <h2 className="mb-3 text-[14px] font-medium text-zinc-950">Needs you</h2>
          {needs.length ? (
            <ul className="flex flex-col divide-y divide-zinc-100" data-testid="needs">
              {needs.map((x, i) => {
                const Icon = NEED_ICON[x.kind];
                return (
                  <li key={i}>
                    <button type="button" onClick={() => open(x)} className="group flex w-full items-center gap-3 py-3 text-left">
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", x.kind === "closing" ? "bg-amber-50 text-amber-600" : x.kind === "send" ? "bg-blue-50 text-blue-600" : "bg-zinc-100 text-zinc-600")}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium text-zinc-900">{x.title}</span>
                        <span className="block truncate text-[12.5px] text-zinc-500">{x.detail}</span>
                      </span>
                      <ArrowRight className="size-4 text-zinc-300 group-hover:text-zinc-700" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-2 py-6 text-[13px] text-zinc-500">
              <CheckCircle2 className="size-4 text-emerald-500" /> {"You're all caught up."}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200/80 p-4 sm:p-5">
          <h2 className="mb-3 flex items-center justify-between text-[14px] font-medium text-zinc-950">
            Next 7 days
            <Btn variant="ghost" className="h-7 px-2.5 text-[12px]" onClick={() => nav.go("schedule")}>
              Schedule <ArrowRight className="size-3.5" />
            </Btn>
          </h2>
          {upcoming.length ? (
            <ul className="flex flex-col gap-2">
              {upcoming.map((e) => (
                <li key={e.id} className={cn("rounded-xl px-3.5 py-2.5", KIND_TONE[e.kind])}>
                  <p className="truncate text-[13px] font-medium text-zinc-900">
                    {e.title}
                    {e.company && <span className="font-normal text-zinc-600"> · {e.company}</span>}
                  </p>
                  <p className="text-[12px] text-zinc-600">
                    {KIND_LABEL[e.kind]} · {fmtWhen(e.starts_at)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-[13px] text-zinc-500">Nothing scheduled this week.</p>
          )}
        </section>
      </div>
    </div>
  );
}

const PIPE: { label: string; stages: string[]; bar: string }[] = [
  { label: STAGE_LABEL.draft, stages: ["draft"], bar: "bg-zinc-300" },
  { label: "Ready", stages: ["ready"], bar: "bg-amber-400" },
  { label: STAGE_LABEL.approved, stages: ["approved"], bar: "bg-[#60a5fa]" },
  { label: STAGE_LABEL.sent, stages: ["sent"], bar: "bg-[#2563eb]" },
  { label: STAGE_LABEL.interview, stages: ["interview"], bar: "bg-violet-500" },
  { label: STAGE_LABEL.offer, stages: ["offer"], bar: "bg-emerald-500" },
  { label: "Closed", stages: ["rejected", "withdrawn"], bar: "bg-zinc-200" },
];

function Pipeline({ stages, onOpen }: { stages: Partial<Record<string, number>>; onOpen: () => void }) {
  const rows = PIPE.map((p) => ({ ...p, n: p.stages.reduce((t, s) => t + (stages[s] ?? 0), 0) }));
  const max = Math.max(1, ...rows.map((r) => r.n));
  const total = rows.reduce((t, r) => t + r.n, 0);
  return (
    <section className="rounded-2xl border border-zinc-200/70 p-4 sm:p-5">
      <h2 className="mb-1 flex items-center justify-between text-[14px] font-medium text-zinc-950">
        Your pipeline
        <Btn variant="ghost" className="h-7 px-2.5 text-[12px]" onClick={onOpen}>
          Applications <ArrowRight className="size-3.5" />
        </Btn>
      </h2>
      <p className="mb-4 text-[12.5px] text-zinc-500">{total ? `${total} application${total > 1 ? "s" : ""} so far` : "Applications you start show up here, stage by stage."}</p>
      <ul className="flex flex-col gap-2.5" data-testid="pipeline">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[92px_1fr_24px] items-center gap-3 text-[12.5px]">
            <span className="text-zinc-600">{r.label}</span>
            <span className="h-2 overflow-hidden rounded-full bg-zinc-100">
              <span className={cn("block h-full rounded-full transition-[width] duration-500", r.bar)} style={{ width: `${(r.n / max) * 100}%` }} />
            </span>
            <span className="text-right font-medium text-zinc-900 tabular-nums">{r.n}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RecentJobs({ jobs, onOpen, onAll }: { jobs: JobItem[]; onOpen: (id: number) => void; onAll: () => void }) {
  const recent = [...jobs].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 5);
  return (
    <section className="rounded-2xl border border-zinc-200/70 p-4 sm:p-5">
      <h2 className="mb-3 flex items-center justify-between text-[14px] font-medium text-zinc-950">
        Recent jobs
        <Btn variant="ghost" className="h-7 px-2.5 text-[12px]" onClick={onAll}>
          All jobs <ArrowRight className="size-3.5" />
        </Btn>
      </h2>
      {recent.length ? (
        <ul className="flex flex-col">
          {recent.map((j) => (
            <li key={j.id}>
              <button type="button" onClick={() => onOpen(j.id)} className="group flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-zinc-50">
                <CompanyMark name={j.company} className="size-9 text-[13px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-zinc-900">{j.title}</span>
                  <span className="block truncate text-[12px] text-zinc-500">
                    {j.company} · {ago(j.updated_at)}
                  </span>
                </span>
                {j.stage ? <StageBadge stage={j.stage} /> : <span className="text-[11.5px] text-zinc-400 capitalize">{j.status}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center rounded-xl bg-zinc-50 px-4 py-8 text-center">
          <span className="mb-2 grid size-10 place-items-center rounded-full bg-[#2563eb]/10 text-[#2563eb]">
            <Briefcase className="size-[18px]" />
          </span>
          <p className="text-[13px] font-medium text-zinc-800">No jobs yet</p>
          <p className="mt-0.5 text-[12px] text-zinc-500">Press New job at the top to save your first one.</p>
        </div>
      )}
    </section>
  );
}
