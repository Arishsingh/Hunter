"use client";

import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { CircleCheck, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Btn, ErrorNote, Field, inputCls, send, useApi } from "./client";
import { FILTERS, KIND_LABEL, KIND_TONE, type HuntEvent, type Kind } from "./events";
import type { JobItem } from "./sections/jobs";

const ROW = 64; // px per hour
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thur", "Fri", "Sat", "Sun"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* The visitor's clock, read in the browser (their time zone), once a minute. */
let minute = 0;
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const snapshot = () => {
  const m = Math.floor(Date.now() / 60_000);
  if (m !== minute) minute = m;
  return minute;
};
const useNow = () => {
  const m = useSyncExternalStore(subscribe, snapshot, () => 0);
  return m ? new Date(m * 60_000) : null;
};

function mondayOf(d: Date) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

function weekTitle(mon: Date) {
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  if (mon.getMonth() === sun.getMonth()) return `${pad(mon.getDate())}-${pad(sun.getDate())} ${MONTHS[mon.getMonth()]} ${mon.getFullYear()}`;
  const left = `${pad(mon.getDate())} ${MONTHS[mon.getMonth()].slice(0, 3)}`;
  const right = `${pad(sun.getDate())} ${MONTHS[sun.getMonth()].slice(0, 3)} ${sun.getFullYear()}`;
  return `${left} – ${right}`;
}

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${pad(m)}${h < 12 ? "am" : "pm"}`;
};
const minsOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

type Placed = HuntEvent & { day: number; start: number; end: number; lane: number; lanes: number };

/** Events of one week placed on days, with side-by-side lanes where they overlap. */
function place(events: HuntEvent[], monday: Date): Placed[] {
  const out: Placed[] = [];
  for (let day = 0; day < 7; day++) {
    const dayStart = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + day);
    const dayEnd = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate() + 1);
    const mine = events
      .filter((e) => new Date(e.starts_at) >= dayStart && new Date(e.starts_at) < dayEnd)
      .map((e) => {
        const s = new Date(e.starts_at);
        const en = new Date(e.ends_at);
        return { ...e, day, start: minsOf(s), end: en >= dayEnd ? 24 * 60 : Math.max(minsOf(en), minsOf(s) + 15), lane: 0, lanes: 1 };
      })
      .sort((a, b) => a.start - b.start || b.end - a.end);
    // group overlapping events into clusters, give each a lane
    let cluster: Placed[] = [];
    let clusterEnd = -1;
    const flush = () => {
      const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
      for (const c of cluster) c.lanes = lanes;
      out.push(...cluster);
      cluster = [];
    };
    for (const e of mine) {
      if (e.start >= clusterEnd && cluster.length) flush();
      const used = new Set(cluster.filter((c) => c.end > e.start).map((c) => c.lane));
      let lane = 0;
      while (used.has(lane)) lane++;
      e.lane = lane;
      cluster.push(e);
      clusterEnd = Math.max(clusterEnd, e.end);
    }
    if (cluster.length) flush();
  }
  return out;
}

type Draft = { id?: number; title: string; kind: Kind; date: string; start: string; end: string; job_id: string; confirmed: boolean; notes: string };

export function Schedule() {
  const now = useNow();
  const [filter, setFilter] = useState<Kind | "all">("all");
  const [offset, setOffset] = useState(0); // weeks from this one
  const [draft, setDraft] = useState<Draft | null>(null);

  let monday: Date | null = null;
  if (now) {
    monday = mondayOf(now);
    monday.setDate(monday.getDate() + offset * 7);
  }
  const weekEnd = monday && new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
  const events = useApi<HuntEvent[]>(monday && weekEnd ? `/api/events?from=${encodeURIComponent(monday.toISOString())}&to=${encodeURIComponent(weekEnd.toISOString())}` : null);
  const jobs = useApi<JobItem[]>(draft ? "/api/jobs" : null);

  const placed = monday ? place((events.data ?? []).filter((e) => filter === "all" || e.kind === filter), monday) : [];

  // the grid shows 6am–7pm, stretched to fit anything earlier or later
  const first = Math.min(6, ...placed.map((e) => Math.floor(e.start / 60)));
  const last = Math.max(19, ...placed.map((e) => Math.ceil(e.end / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const y = (mins: number) => ((mins - first * 60) / 60) * ROW;

  const todayIndex = now && offset === 0 ? (now.getDay() + 6) % 7 : -1;
  const nowMins = now ? minsOf(now) : -1;
  const showNow = todayIndex >= 0 && nowMins >= first * 60 && nowMins <= last * 60;

  const newAt = (day: number, mins: number) => {
    if (!monday) return;
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + day, 0, Math.floor(mins / 30) * 30);
    const e = new Date(d.getTime() + 45 * 60_000);
    setDraft({ title: "", kind: filter === "all" ? "interview" : filter, date: localDay(d), start: localTime(d), end: localTime(e), job_id: "", confirmed: false, notes: "" });
  };

  const edit = (e: HuntEvent) => {
    const s = new Date(e.starts_at);
    const en = new Date(e.ends_at);
    setDraft({ id: e.id, title: e.title, kind: e.kind, date: localDay(s), start: localTime(s), end: localTime(en), job_id: e.job_id ? String(e.job_id) : "", confirmed: !!e.confirmed, notes: e.notes });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* title + filters */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 pt-6 pb-5 sm:px-11">
        <h1 className="min-w-[230px] text-[clamp(1.3rem,2.2vw,1.6rem)] font-medium tracking-[-0.02em] text-zinc-950" suppressHydrationWarning>
          {monday ? weekTitle(monday) : " "}
        </h1>
        <div className="flex items-center gap-1.5 max-sm:-mx-5 max-sm:w-[calc(100%+2.5rem)] max-sm:overflow-x-auto max-sm:px-5 sm:flex-wrap [&::-webkit-scrollbar]:hidden" role="group" aria-label="Show">
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors",
                  on ? "bg-[#2563eb] text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200",
                )}
              >
                {on && <CircleCheck className="size-3.5" />}
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-1 text-[12.5px] text-zinc-500">
          <button type="button" aria-label="Previous week" onClick={() => setOffset((o) => o - 1)} className="grid size-8 place-items-center rounded-full hover:bg-zinc-100">
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setOffset(0)}
            className={cn("h-8 rounded-full px-3 font-medium", offset === 0 ? "text-zinc-400" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200")}
          >
            This week
          </button>
          <button type="button" aria-label="Next week" onClick={() => setOffset((o) => o + 1)} className="grid size-8 place-items-center rounded-full hover:bg-zinc-100">
            <ChevronRight className="size-4" />
          </button>
          <Btn className="ml-2" onClick={() => now && newAt(todayIndex >= 0 ? todayIndex : 0, Math.max(9 * 60, todayIndex >= 0 ? nowMins + 30 : 9 * 60))}>
            <Plus className="size-4" /> Add
          </Btn>
        </div>
      </div>

      {events.error && <ErrorNote text={events.error} retry={events.reload} />}

      {/* calendar */}
      <div className="min-h-0 flex-1 overflow-auto border-t border-zinc-100">
        <div className="grid min-w-[900px] grid-cols-[64px_repeat(7,minmax(118px,1fr))]">
          {/* day headers */}
          <div className="sticky top-0 z-20 border-b border-zinc-100 bg-white" />
          {DAY_NAMES.map((name, i) => {
            const d = monday ? new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i) : null;
            const today = i === todayIndex;
            return (
              <div
                key={name}
                className={cn(
                  "sticky top-0 z-20 border-b border-l border-zinc-100 py-1.5 text-center text-[12px]",
                  today ? "border-l-[#2563eb] bg-[#2563eb] text-white" : "bg-white text-zinc-700",
                )}
                suppressHydrationWarning
              >
                {d ? `${d.getDate()} - ${name}` : name}
              </div>
            );
          })}

          {/* hour labels */}
          <div className="relative" style={{ height: hours.length * ROW }}>
            {hours.map((h) => (
              <span key={h} className="absolute right-0 left-0 pl-4 text-[12px] text-zinc-500" style={{ top: y(h * 60) + 18 }}>
                {pad(h % 24)}:00
              </span>
            ))}
          </div>

          {/* day columns */}
          {DAY_NAMES.map((name, i) => (
            <div
              key={name}
              className="relative cursor-copy border-l border-zinc-100"
              data-testid={`day-${i}`}
              title="Click to add"
              onClick={(ev) => {
                if (ev.target !== ev.currentTarget) return;
                const r = ev.currentTarget.getBoundingClientRect();
                newAt(i, first * 60 + ((ev.clientY - r.top) / ROW) * 60);
              }}
              style={{
                height: hours.length * ROW,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${ROW - 1}px, #f1f1f2 ${ROW - 1}px ${ROW}px)`,
              }}
            >
              {placed
                .filter((e) => e.day === i)
                .map((e) => (
                  <EventCard key={e.id} e={e} top={y(e.start)} height={Math.max(40, y(e.end) - y(e.start) - 2)} onOpen={() => edit(e)} />
                ))}

              {[...new Set(placed.filter((e) => e.day === i).map((e) => e.kind))].length > 0 && (
                <div className="pointer-events-none absolute right-0 bottom-3 left-0 flex justify-center gap-1.5" aria-hidden>
                  {[...new Set(placed.filter((e) => e.day === i).map((e) => e.kind))].slice(0, 2).map((k) => (
                    <span key={k} className={cn("grid size-[26px] place-items-center rounded-full text-zinc-800 ring-1 ring-black/[0.04]", KIND_TONE[k])}>
                      <Pencil className="size-3" />
                    </span>
                  ))}
                </div>
              )}

              {i === todayIndex && showNow && (
                <div className="pointer-events-none absolute right-0 left-0 z-10" style={{ top: y(nowMins) }}>
                  <div className="h-[2px] bg-[#2563eb]" />
                  <span className="absolute top-1/2 -left-[26px] -translate-y-1/2 rounded-full bg-[#2563eb] px-2 py-0.5 text-[11px] font-medium text-white tabular-nums">
                    {now!.getHours()}:{pad(now!.getMinutes())}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <EventDialog draft={draft} setDraft={setDraft} jobs={jobs.data ?? []} onSaved={events.reload} />
    </div>
  );
}

function EventCard({ e, top, height, onOpen }: { e: Placed; top: number; height: number; onOpen: () => void }) {
  const tall = height > 84;
  const w = 100 / e.lanes;
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="event"
      className={cn("absolute overflow-hidden rounded-[6px] px-2 py-[5px] text-left leading-[1.35] shadow-[0_1px_0_rgba(0,0,0,0.03)] ring-zinc-900/20 hover:ring-1", KIND_TONE[e.kind])}
      style={{ top: top + 1, height, left: `calc(${e.lane * w}% + 3px)`, width: `calc(${w}% - 6px)` }}
    >
      <div className="flex items-start justify-between gap-1">
        <h3 className="truncate text-[11.5px] font-medium text-zinc-800">
          {e.title}
          {e.company && <span className="font-normal text-zinc-600"> · {e.company}</span>}
        </h3>
        <MoreHorizontal className="size-3.5 shrink-0 text-zinc-600" aria-hidden />
      </div>
      <p className="truncate text-[11px] text-zinc-500">
        {clock(e.start)} - {clock(e.end)}
      </p>
      {tall && (
        <div className="absolute right-2 bottom-1.5 left-2 flex items-center justify-between">
          {e.confirmed ? (
            <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] text-zinc-700">
              <CircleCheck className="size-3 text-emerald-600" /> Confirmed
            </span>
          ) : (
            <span className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] text-zinc-600">{KIND_LABEL[e.kind]}</span>
          )}
          <MoreHorizontal className="size-3.5 text-zinc-500" aria-hidden />
        </div>
      )}
    </button>
  );
}

function EventDialog({ draft, setDraft, jobs, onSaved }: { draft: Draft | null; setDraft: (d: Draft | null) => void; jobs: JobItem[]; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => draft && setDraft({ ...draft, [k]: v });

  const save = async () => {
    if (!draft) return;
    const starts = new Date(`${draft.date}T${draft.start}`);
    let ends = new Date(`${draft.date}T${draft.end}`);
    if (ends <= starts) ends = new Date(ends.getTime() + 864e5); // ends after midnight
    setBusy(true);
    try {
      const body = { title: draft.title, kind: draft.kind, starts_at: starts.toISOString(), ends_at: ends.toISOString(), job_id: draft.job_id ? Number(draft.job_id) : null, confirmed: draft.confirmed, notes: draft.notes };
      if (draft.id) await send("PATCH", `/api/events/${draft.id}`, body);
      else await send("POST", "/api/events", body);
      toast.success(draft.id ? "Event updated" : "Added to your schedule");
      setDraft(null);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!draft?.id || !confirm(`Delete "${draft.title}"?`)) return;
    setBusy(true);
    try {
      await send("DELETE", `/api/events/${draft.id}`);
      toast.success("Event deleted");
      setDraft(null);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{draft?.id ? "Edit event" : "Add to schedule"}</DialogTitle>
          <DialogDescription>Interviews, deadlines, follow-ups and tasks. Times are in your time zone.</DialogDescription>
        </DialogHeader>
        {draft && (
          <form
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <Field label="Title" className="col-span-2">
              <input className={inputCls} required maxLength={160} value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="Interview with the design team" autoFocus />
            </Field>
            <Field label="Kind">
              <select className={inputCls} value={draft.kind} onChange={(e) => set("kind", e.target.value as Kind)}>
                {Object.entries(KIND_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input className={inputCls} type="date" required value={draft.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
            <Field label="Starts">
              <input className={inputCls} type="time" required value={draft.start} onChange={(e) => set("start", e.target.value)} />
            </Field>
            <Field label="Ends">
              <input className={inputCls} type="time" required value={draft.end} onChange={(e) => set("end", e.target.value)} />
            </Field>
            <Field label="For which job?" className="col-span-2">
              <select className={inputCls} value={draft.job_id} onChange={(e) => set("job_id", e.target.value)}>
                <option value="">Not linked to a job</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} · {j.company}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes" className="col-span-2">
              <textarea className={cn(inputCls, "min-h-16")} maxLength={2000} value={draft.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
            <label className="col-span-2 flex items-center gap-2 text-[13px] text-zinc-700">
              <input type="checkbox" className="size-4 accent-[#2563eb]" checked={draft.confirmed} onChange={(e) => set("confirmed", e.target.checked)} />
              Confirmed
            </label>
            <div className="col-span-2 flex items-center gap-2">
              {draft.id && (
                <Btn variant="danger" onClick={remove} disabled={busy}>
                  <Trash2 className="size-4" /> Delete
                </Btn>
              )}
              <Btn variant="ghost" className="ml-auto" onClick={() => setDraft(null)}>
                Cancel
              </Btn>
              <Btn type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </Btn>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
