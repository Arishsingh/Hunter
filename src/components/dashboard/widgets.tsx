"use client";

import { ArrowUpRight, CalendarCheck2, CalendarDays, CalendarRange, CheckCircle2, ListTodo, Plus, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { CompanyMark, useLive, useNav } from "./client";
import { KIND_LABEL, KIND_TONE, type Kind } from "./events";

type Upcoming = { id: number; title: string; kind: Kind; starts_at: string; ends_at: string; company: string | null };
type Need = { kind: "prepare" | "approve" | "send" | "closing" | "check" | "followup"; title: string; detail: string; jobId: number | null; appId: number | null };
type Overview = { needs: Need[]; upcoming: Upcoming[] };

const card = "rounded-[22px] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04]";
const URGENT = new Set<Need["kind"]>(["closing", "send"]);

const time = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const dayTag = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }).toUpperCase();
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

function Head({ icon: Icon, title, children }: { icon: typeof CalendarDays; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <Icon className="size-4 text-zinc-700" />
      <h2 className="text-[14px] font-medium text-zinc-950">{title}</h2>
      <div className="ml-auto flex items-center">{children}</div>
    </div>
  );
}

function Foot({ label, onClick, dots = 0 }: { label: string; onClick: () => void; dots?: number }) {
  return (
    <div className="mt-3 flex items-center">
      <button type="button" onClick={onClick} className="text-[12px] text-zinc-400 hover:text-zinc-900">
        {label}
      </button>
      {dots > 1 && (
        <span className="ml-auto flex items-center gap-1" aria-hidden>
          {Array.from({ length: Math.min(dots, 3) }, (_, i) => (
            <span key={i} className={cn("h-1 rounded-full", i === 0 ? "w-3 bg-[#2563eb]" : "w-1 bg-zinc-300")} />
          ))}
        </span>
      )}
    </div>
  );
}

function Blank({ loading, icon: Icon, text, action, onAction, tone = "text-[#2563eb]" }: { loading: boolean; icon: typeof Sun; text: string; action?: string; onAction?: () => void; tone?: string }) {
  if (loading) return <div className="h-[88px] animate-pulse rounded-2xl bg-zinc-50" />;
  return (
    <div className="flex flex-col items-center rounded-2xl bg-zinc-50/80 px-3 py-4 text-center">
      <span className={cn("mb-1.5 grid size-8 place-items-center rounded-full bg-white shadow-[0_1px_2px_rgba(16,24,40,0.06)]", tone)}>
        <Icon className="size-4" />
      </span>
      <p className="text-[12px] text-zinc-500">{text}</p>
      {action && (
        <button type="button" onClick={onAction} className="mt-1 text-[12px] font-medium text-[#2563eb] hover:underline">
          {action}
        </button>
      )}
    </div>
  );
}

/** The column of small cards on the right: what's coming, today, and what needs you. */
export function Widgets({ className, onNewJob }: { className?: string; onNewJob: () => void }) {
  const nav = useNav();
  const o = useLive<Overview>("/api/overview");
  const upcoming = o.data?.upcoming ?? [];
  const needs = o.data?.needs ?? [];
  const now = o.data ? new Date() : null; // only on the client, once data is here
  const today = now ? upcoming.filter((e) => sameDay(new Date(e.starts_at), now)) : [];

  return (
    <aside className={cn("min-h-0 flex-col gap-3 overflow-y-auto", className)} aria-label="At a glance">
      {/* like "Webinars": two big time tiles */}
      <section className={card}>
        <Head icon={CalendarRange} title="Coming up">
          <button type="button" aria-label="Open schedule" onClick={() => nav.go("schedule")} className="grid size-7 place-items-center rounded-full text-zinc-700 hover:bg-zinc-100">
            <ArrowUpRight className="size-4" />
          </button>
        </Head>
        {upcoming.length ? (
          <div className="grid grid-cols-2 gap-2.5">
            {upcoming.slice(0, 2).map((e) => (
              <button key={e.id} type="button" onClick={() => nav.go("schedule")} className="flex flex-col rounded-2xl bg-zinc-50 p-3 text-left hover:bg-zinc-100/80">
                <span className="flex items-center justify-between">
                  <CompanyMark name={e.company ?? e.title} className="size-7 text-[11px]" />
                  <span className="text-[10px] text-zinc-400">{dayTag(e.starts_at)}</span>
                </span>
                <span className="mt-3 text-[26px] leading-none font-light tracking-[-0.02em] text-zinc-950 tabular-nums">{time(e.starts_at)}</span>
                <span className="mt-2 line-clamp-2 text-[11.5px] leading-snug text-zinc-500">
                  {e.title}
                  {e.company && ` · ${e.company}`}
                </span>
              </button>
            ))}
            {upcoming.length === 1 && (
              <button type="button" onClick={() => nav.go("schedule")} className="grid place-items-center rounded-2xl border border-dashed border-zinc-200 p-3 text-[11.5px] text-zinc-400 hover:text-zinc-700">
                <Plus className="mb-1 size-4" />
                Plan something
              </button>
            )}
          </div>
        ) : (
          <Blank loading={o.loading} icon={CalendarCheck2} text="Nothing in the next 7 days" action="Plan something" onAction={() => nav.go("schedule")} />
        )}
        <Foot label="View schedule" onClick={() => nav.go("schedule")} dots={upcoming.length} />
      </section>

      {/* like "Events": today's date and what's on */}
      <section className={card}>
        <Head icon={CalendarDays} title="Today">
          <span className="text-[12px] text-zinc-400">{now?.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
        </Head>
        {today.length ? (
          <ul className="flex flex-col gap-2">
            {today.map((e) => (
              <li key={e.id} className="rounded-2xl bg-zinc-50 p-3">
                <p className="text-[11.5px] leading-tight text-zinc-500">{e.company ?? KIND_LABEL[e.kind]}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-zinc-950">{e.title}</span>
                    <span className="block text-[11.5px] text-zinc-500 tabular-nums">
                      {time(e.starts_at)} – {time(e.ends_at)}
                    </span>
                  </span>
                  <span className={cn("size-2.5 shrink-0 rounded-full ring-2 ring-white", KIND_TONE[e.kind])} title={KIND_LABEL[e.kind]} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Blank loading={o.loading} icon={Sun} text="Nothing scheduled today" />
        )}
        <Foot label="View all events" onClick={() => nav.go("schedule")} />
      </section>

      {/* like "Tasks": what needs you, tagged */}
      <section className={card}>
        <Head icon={ListTodo} title="Needs you">
          <button type="button" aria-label="New job" onClick={onNewJob} className="grid size-7 place-items-center rounded-full text-zinc-700 hover:bg-zinc-100">
            <Plus className="size-4" />
          </button>
        </Head>
        {needs.length ? (
          <ul className="flex flex-col gap-1" data-testid="widget-needs">
            {needs.slice(0, 5).map((n, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => (n.appId ? nav.go("applications", n.appId) : n.jobId ? nav.go("jobs", n.jobId) : nav.go("overview"))}
                  className="flex w-full items-center gap-3 rounded-xl px-1.5 py-2 text-left hover:bg-zinc-50"
                >
                  <span className={cn("h-4 w-7 shrink-0 rounded-full p-0.5", URGENT.has(n.kind) ? "bg-[#2563eb]" : "bg-zinc-200")} aria-hidden>
                    <span className={cn("block size-3 rounded-full bg-white", URGENT.has(n.kind) && "ml-auto")} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium text-zinc-900">{n.title}</span>
                    <span className="block truncate text-[11px] text-zinc-400">{n.detail}</span>
                  </span>
                  <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium", URGENT.has(n.kind) ? "bg-red-50 text-red-600 ring-1 ring-red-200" : "bg-[#2563eb]/10 text-[#2563eb]")}>
                    {URGENT.has(n.kind) ? "Urgent" : "To-do"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Blank loading={o.loading} icon={CheckCircle2} text="You're all caught up" tone="text-emerald-500" />
        )}
        <Foot label="View all" onClick={() => nav.go("overview")} dots={needs.length > 5 ? 2 : 0} />
      </section>
    </aside>
  );
}
