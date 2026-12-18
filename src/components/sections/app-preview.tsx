"use client";

import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  Loader2,
  Search,
  Briefcase,
  Star,
  CalendarDays,
  CalendarRange,
  Send,
  Archive,
  Flag,
  ChevronDown,
  Filter,
  Plus,
  Bell,
  Settings,
  PanelLeft,
  MoreHorizontal,
  UserPlus,
  History,
  MapPin,
  Globe,
  CheckCheck,
  FileText,
  Download,
  Paperclip,
  Smile,
  AtSign,
  Calendar,
  Zap,
  ArrowUpRight,
  TrendingUp,
  ArrowRight,
  BadgeCheck,
  Fingerprint,
} from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

/**
 * Preview of the HUNTER dashboard for the hero. Every company here is invented.
 *
 * Scrolling plays one application through: the list drifts, your reply arrives,
 * Hunter attaches the resume, the approval is typed, then it sends and every
 * count updates. Scrolling back rewinds it. Pass the hero's scroll progress.
 */

/** Scroll progress at which each stage begins (stage 0 is the resting view). */
const STAGES = [0.03, 0.08, 0.13, 0.19, 0.25];

const reveal = {
  initial: { opacity: 0, height: 0, y: 8 },
  animate: { opacity: 1, height: "auto", y: 0 },
  exit: { opacity: 0, height: 0, y: 8 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
};

/** A number that rolls when it changes. */
function Roll({ value, className }: { value: string | number; className?: string }) {
  return (
    <span className={cn("relative inline-flex overflow-hidden", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Avatar({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white ring-2 ring-white",
        className,
      )}
    >
      {label}
    </span>
  );
}

const NAV = [
  { icon: Briefcase, label: "All jobs", count: "24", active: true },
  { icon: Flag, label: "Priority", count: "3" },
  { icon: CalendarDays, label: "Today", dot: true },
  { icon: CalendarRange, label: "This week" },
  { icon: Star, label: "Starred" },
  { icon: Send, label: "Sent" },
  { icon: Archive, label: "Archive" },
];

const SEARCHES = [
  { label: "Remote · Product", color: "bg-blue-500", status: "bg-amber-400" },
  { label: "Berlin · Systems", color: "bg-fuchsia-500", status: "bg-amber-400" },
  { label: "London · Growth", color: "bg-rose-500", status: "bg-emerald-500" },
];

const TABS = [
  { label: "All", n: 24, active: true },
  { label: "Can apply", n: 8 },
  { label: "Needs you", n: 2 },
  { label: "Sent", n: 3 },
];

const JOBS = [
  { company: "Fernway Studio", initials: "FS", tint: "bg-gradient-to-br from-violet-500 to-indigo-600", role: "Senior Product Designer", note: "Ready to send. Every line backed by a fact.", when: "2m", active: true },
  { company: "Lumen Freight", initials: "LF", tint: "bg-gradient-to-br from-sky-400 to-blue-600", role: "Design Systems Lead", note: "Needs you: what is your notice period?", when: "5m", star: true },
  { company: "Cobalt Health", initials: "CH", tint: "bg-gradient-to-br from-emerald-400 to-teal-600", role: "Product Designer, Growth", note: "Two years short of the requirement.", when: "12m", badge: "Closing soon" },
  { company: "Quarry & Co", initials: "QC", tint: "bg-gradient-to-br from-amber-400 to-orange-500", role: "Interaction Designer", note: "Confirmed: receipt saved as evidence.", when: "18m", unread: true },
  { company: "Tidewell", initials: "TW", tint: "bg-gradient-to-br from-cyan-400 to-sky-600", role: "UX Researcher", note: "Hunter drafted 6 of 7 answers.", when: "24m" },
  { company: "Orchard Systems", initials: "OS", tint: "bg-gradient-to-br from-lime-400 to-green-600", role: "Lead Designer", note: "Approved and sent. Waiting on reply.", when: "1h" },
  { company: "Pine & Pixel", initials: "PP", tint: "bg-gradient-to-br from-pink-400 to-rose-600", role: "Product Designer", note: "Looks like a scam: asks for a fee.", when: "1h" },
];

const INFO = [
  { k: "Company", v: "Fernway Studio" },
  { k: "Role", v: "Senior Product Designer" },
  { k: "Industry", v: "Design & e-commerce" },
  { k: "Location", v: "Remote, EU" },
  { k: "Team size", v: "51–200" },
];

/** `fill`: no window frame; the workspace fills its parent (the signed-in dashboard). */
export function AppPreview({ className, progress, fill = false }: { className?: string; progress?: MotionValue<number>; fill?: boolean }) {
  const fallback = useMotionValue(1);
  const p = progress ?? fallback;
  const stageOf = (v: number) => STAGES.filter((t) => v >= t).length;
  const [stage, setStage] = useState(() => stageOf(p.get()));
  useMotionValueEvent(p, "change", (v) => setStage(stageOf(v)));
  const infoY = useTransform(p, [0, 0.35], [0, -24]);
  const sent = stage >= 5;

  return (
    <div
      className={cn(
        fill
          ? "flex h-full min-h-0 flex-col"
          : "rounded-[22px] border border-white/70 bg-white/35 p-2 shadow-[0_40px_100px_-30px_rgba(20,60,150,0.55)] backdrop-blur-2xl",
        className,
      )}
    >
      {/* window chrome */}
      {!fill && (
        <div className="flex items-center gap-2 px-3 pt-1.5 pb-2.5">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>
      )}

      <div className={cn("grid overflow-hidden bg-white text-zinc-800", fill ? "min-h-0 flex-1" : "h-[660px] rounded-2xl ring-1 ring-black/5", "grid-cols-[220px_300px_minmax(0,1fr)_210px] max-xl:grid-cols-[220px_300px_minmax(0,1fr)] max-lg:grid-cols-[280px_minmax(0,1fr)] max-md:grid-cols-1")}>
        {/* ── sidebar ── */}
        <aside className="flex flex-col gap-3.5 border-r border-zinc-100 p-4 max-lg:hidden">
          <div className="flex items-center justify-between">
            <Wordmark className="h-4 w-auto text-zinc-950" />
            <PanelLeft className="size-4 text-zinc-400" />
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-[12px] text-zinc-400">
            <Search className="size-3.5" /> Search…
            <kbd className="ml-auto text-[10px]">⌘K</kbd>
          </div>

          <nav className="flex flex-col gap-0.5">
            {NAV.map(({ icon: Icon, label, count: base, active, dot }) => {
              const count = label === "Sent" && sent ? "1 new" : base;
              return (
              <div
                key={label}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[12.5px]",
                  active ? "bg-zinc-100 font-semibold text-zinc-950" : "text-zinc-600",
                )}
              >
                <Icon className="size-4" />
                {label}
                {count && (
                  <Roll
                    value={count}
                    className={cn(
                      "ml-auto text-[11px]",
                      active ? "rounded-md bg-white px-1.5 font-semibold shadow-sm" : label === "Sent" ? "font-medium text-emerald-600" : "text-zinc-500",
                    )}
                  />
                )}
                {dot && <span className="ml-auto size-1 rounded-full bg-zinc-400" />}
              </div>
              );
            })}
          </nav>

          <div>
            <div className="flex items-center justify-between px-2.5 text-[10.5px] font-semibold tracking-wider text-zinc-400 uppercase">
              Saved searches <MoreHorizontal className="size-3.5" />
            </div>
            <div className="mt-2 flex flex-col gap-0.5">
              {SEARCHES.map((s) => (
                <div key={s.label} className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[12.5px] text-zinc-600">
                  <span className={cn("size-2.5 rounded-full", s.color)} />
                  {s.label}
                  <span className={cn("ml-auto size-1.5 rounded-full", s.status)} />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto rounded-2xl bg-zinc-50 p-3.5 ring-1 ring-zinc-100">
            <TrendingUp className="size-4 text-blue-600" />
            <div className="mt-2 text-[13px] font-semibold text-zinc-950">Upgrade to Pro</div>
            <div className="mt-0.5 text-[11px] leading-snug text-zinc-500">Unlock daily job discovery and deeper matching.</div>
            <span className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-white">
              Upgrade <ArrowRight className="size-3" />
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Avatar label="AS" className="bg-gradient-to-br from-zinc-600 to-zinc-900" />
            <div className="leading-tight">
              <div className="text-[12.5px] font-semibold text-zinc-950">Arish Singh</div>
              <div className="text-[11px] text-zinc-500">Founder</div>
            </div>
            <ChevronDown className="ml-auto size-4 text-zinc-400" />
          </div>
        </aside>

        {/* ── list ── */}
        <section className="flex min-w-0 flex-col overflow-hidden border-r border-zinc-100 max-md:hidden">
          <div className="px-4 pt-4">
            <div className="flex items-center gap-1 text-[15px] font-semibold text-zinc-950">
              Jobs <ChevronDown className="size-4 text-zinc-500" />
            </div>
            <div className="text-[11.5px] text-zinc-500">From your saved searches</div>
          </div>
          <div className="mt-3 flex gap-3 overflow-hidden border-b border-zinc-100 px-4 text-[12px] whitespace-nowrap">
            {TABS.map((t) => (
              <span
                key={t.label}
                className={cn(
                  "flex items-center gap-1.5 pb-2.5",
                  t.active ? "border-b-2 border-blue-600 font-semibold text-zinc-950" : "text-zinc-600",
                )}
              >
                {t.label}
                <Roll
                  value={t.label === "Needs you" ? (stage >= 1 ? 1 : 2) : t.label === "Sent" ? (sent ? 4 : 3) : t.n}
                  className="rounded-md bg-zinc-100 px-1.5 text-[10.5px] text-zinc-500"
                />
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 px-4 py-3 text-[11px] whitespace-nowrap text-zinc-700">
            {["Sources", "Priority", "Last 7 days"].map((f) => (
              <span key={f} className="flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1">
                {f} <ChevronDown className="size-3" />
              </span>
            ))}
            <span className="rounded-lg border border-zinc-200 p-1.5">
              <Filter className="size-3" />
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
          <motion.ul className="flex flex-col gap-0.5 px-2">
            {JOBS.map((j) => (
              <li
                key={j.company}
                className={cn(
                  "flex gap-3 rounded-xl px-2.5 py-2.5 transition-colors duration-500",
                  j.active ? (sent ? "bg-emerald-50/70 ring-1 ring-emerald-100" : "bg-blue-50/70 ring-1 ring-blue-100") : "border-b border-zinc-50",
                )}
              >
                <Avatar label={j.initials} className={j.tint} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("truncate text-[12.5px] font-semibold", j.active ? "text-blue-700" : "text-zinc-950")}>
                      {j.company}
                    </span>
                    {j.badge && (
                      <span className="shrink-0 rounded-md bg-rose-50 px-1.5 text-[10px] font-medium text-rose-600">{j.badge}</span>
                    )}
                    <span className={cn("ml-auto shrink-0 text-[11px]", j.active ? "font-medium text-blue-700" : "text-zinc-400")}>
                      {j.when}
                    </span>
                  </div>
                  <div className={cn("truncate text-[11.5px] font-medium", j.active ? "text-blue-700" : "text-zinc-800")}>{j.role}</div>
                  <div className="flex items-center gap-2">
                    <span className={cn("truncate text-[11px]", j.active && sent ? "font-medium text-emerald-700" : "text-zinc-500")}>
                      {j.active && sent ? "Sent. Waiting on the receipt." : j.note}
                    </span>
                    {j.star && <Star className="ml-auto size-3 shrink-0 fill-amber-400 text-amber-400" />}
                    {j.unread && <span className="ml-auto size-2 shrink-0 rounded-full bg-blue-600" />}
                  </div>
                </div>
              </li>
            ))}
          </motion.ul>
          </div>
        </section>

        {/* ── detail / thread ── */}
        <section className="flex min-w-0 flex-col">
          {/* top bar */}
          <div className="flex items-center justify-end gap-2 border-b border-zinc-100 px-4 py-3">
            <span className="flex items-center gap-1.5 rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[11.5px] font-medium text-zinc-800">
              <Plus className="size-3.5" /> Add job
            </span>
            <span className="relative rounded-full border border-zinc-200 p-1.5">
              <Bell className="size-3.5 text-zinc-600" />
              <span className="absolute top-1 right-1 size-1.5 rounded-full bg-rose-500" />
            </span>
            <span className="rounded-full border border-zinc-200 p-1.5">
              <Settings className="size-3.5 text-zinc-600" />
            </span>
          </div>

          {/* job header */}
          <div className="flex items-start gap-3 bg-zinc-50/60 px-4 py-3.5">
            <Avatar label="FS" className="size-10 bg-gradient-to-br from-violet-500 to-indigo-600 text-[12px]" />
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-zinc-950">Senior Product Designer</div>
              <div className="flex flex-wrap items-center gap-x-1.5 text-[11.5px] whitespace-nowrap text-zinc-500">
                Fernway Studio <span>•</span>{" "}
                <span className="flex items-center gap-1">
                  <MapPin className="size-3" /> Remote, EU
                </span>{" "}
                <span className="max-sm:hidden">•</span> <span className="max-sm:hidden">€78–92k</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] whitespace-nowrap text-zinc-700">
                <span
                  className={cn(
                    "flex items-center gap-1 rounded-lg px-2 py-0.5 ring-1 transition-colors duration-500",
                    sent ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white ring-zinc-200",
                  )}
                >
                  {sent ? <CheckCheck className="size-3" /> : <BadgeCheck className="size-3 text-emerald-600" />}
                  <Roll value={sent ? "Sent to Fernway" : "You can apply"} />
                </span>
                <span className="flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 ring-1 ring-zinc-200">
                  <Globe className="size-3" /> Careers portal
                </span>
              </div>
            </div>
            <div className="ml-auto flex gap-2.5 text-zinc-500">
              <Star className="size-4 max-sm:hidden" />
              <UserPlus className="size-4 max-sm:hidden" />
              <History className="size-4 max-sm:hidden" />
              <MoreHorizontal className="size-4" />
            </div>
          </div>

          {/* thread */}
          <div className="flex flex-1 flex-col gap-0 overflow-hidden px-4">
            <div className="flex gap-3 border-b border-zinc-100 py-3">
              <Avatar label="H" className="bg-zinc-950" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[12.5px]">
                  <span className="font-semibold text-zinc-950">Hunter</span>
                  <span className="text-zinc-400">• 10:24 AM</span>
                  <MoreHorizontal className="ml-auto size-3.5 text-zinc-400" />
                </div>
                <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-700">
                  I read the posting. You can apply: your EU work rights and six years in product design
                  are confirmed facts. One question needs you: your notice period.
                </p>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {stage >= 1 && (
                <motion.div key="m2" {...reveal} className="overflow-hidden">
            <div className="flex gap-3 border-b border-zinc-100 py-3">
              <Avatar label="AS" className="bg-gradient-to-br from-zinc-600 to-zinc-900" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[12.5px]">
                  <span className="font-semibold text-zinc-950">Arish Singh</span>
                  <span className="text-zinc-400">• 10:27 AM</span>
                  <CheckCheck className="ml-auto size-3.5 text-blue-600" />
                </div>
                <p className="mt-0.5 text-[12px] text-zinc-700">Four weeks. Add it to my facts.</p>
              </div>
            </div>

                </motion.div>
              )}
              {stage >= 2 && (
                <motion.div key="m3" {...reveal} className="overflow-hidden">
            <div className="flex gap-3 py-3">
              <Avatar label="H" className="bg-zinc-950" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[12.5px]">
                  <span className="font-semibold text-zinc-950">Hunter</span>
                  <span className="text-zinc-400">• 10:30 AM</span>
                  <CheckCheck className="ml-auto size-3.5 text-blue-600" />
                </div>
                <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-700">
                  Done. Your resume and answers are ready, and every line traces back to a fact. Approve
                  to send.
                </p>
                <div className="mt-2 inline-flex items-center gap-2.5 rounded-xl border border-zinc-200 px-2.5 py-2">
                  <span className="grid size-7 place-items-center rounded-lg bg-rose-500 text-white">
                    <FileText className="size-3.5" />
                  </span>
                  <div className="leading-tight">
                    <div className="text-[11.5px] font-semibold text-zinc-900">Resume_Fernway.pdf</div>
                    <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                      <Fingerprint className="size-2.5" /> 7c2a·91e4 · 1 page
                    </div>
                  </div>
                  <Download className="ml-3 size-3.5 text-zinc-500" />
                </div>
              </div>
            </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* composer */}
          <div className="mx-4 mb-4 rounded-2xl border border-zinc-200">
            <div className="flex gap-5 border-b border-zinc-100 px-3.5 pt-2.5 text-[12px]">
              <span className="border-b-2 border-blue-600 pb-2 font-semibold text-blue-600">Reply</span>
              <span className="text-zinc-500">Note</span>
              <span className="text-zinc-500">Ask Hunter</span>
            </div>
            <div className="h-[30px] px-3.5 pt-2.5 text-[12px]">
              {stage >= 3 ? (
                <motion.span
                  key="typed"
                  initial={{ clipPath: "inset(0 100% 0 0)" }}
                  animate={{ clipPath: "inset(0 0% 0 0)" }}
                  transition={{ duration: 0.7, ease: "linear" }}
                  className="inline-block text-zinc-800"
                >
                  Looks good. Approve and send it.
                </motion.span>
              ) : (
                <span className="text-zinc-400">Write a message…</span>
              )}
            </div>
            <div className="flex items-center gap-3 px-3.5 pt-3 pb-2.5 text-zinc-500">
              <Paperclip className="size-4" />
              <Smile className="size-4" />
              <AtSign className="size-4" />
              <Calendar className="size-4" />
              <Zap className="size-4" />
              <motion.span
                layout
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "ml-auto flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap text-white transition-colors duration-500",
                  sent ? "bg-emerald-600" : stage === 4 ? "bg-zinc-700" : "bg-zinc-950",
                  stage === 3 && "ring-4 ring-blue-500/20",
                )}
              >
                {sent ? (
                  <>Sent <CheckCheck className="size-3.5" /></>
                ) : stage === 4 ? (
                  <>Sending <Loader2 className="size-3 animate-spin" /></>
                ) : (
                  <>Approve &amp; send <Send className="size-3" /></>
                )}
              </motion.span>
            </div>
          </div>
        </section>

        {/* ── job info ── */}
        <motion.aside style={{ y: fill ? 0 : infoY }} className="flex flex-col gap-3 border-l border-zinc-100 px-4 py-4 max-xl:hidden">
          <div className="text-[13.5px] font-semibold text-zinc-950">Job info</div>
          {INFO.map((r) => (
            <div key={r.k}>
              <div className="text-[11px] font-medium text-zinc-500">{r.k}</div>
              <div className="text-[12.5px] text-zinc-800">{r.v}</div>
            </div>
          ))}
          <div>
            <div className="text-[11px] font-medium text-zinc-500">Website</div>
            <div className="flex items-center gap-1 text-[12.5px] text-blue-600">
              fernway.studio <ArrowUpRight className="size-3" />
            </div>
          </div>
          <div className="mt-1 border-t border-zinc-100 pt-3 text-[13px] font-semibold text-zinc-950">Application</div>
          <div>
            <div className="text-[11px] font-medium text-zinc-500">Owner</div>
            <div className="mt-1 flex items-center gap-2 text-[12.5px] text-zinc-800">
              <Avatar label="AS" className="size-6 bg-gradient-to-br from-zinc-600 to-zinc-900 text-[9px]" />
              Arish Singh
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-zinc-500">Status</div>
            <span
              className={cn(
                "mt-1 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11.5px] font-medium transition-colors duration-500",
                sent ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700",
              )}
            >
              {sent ? <Send className="size-3" /> : <BadgeCheck className="size-3" />}
              <Roll value={sent ? "Sent" : "Can apply"} />
              <ChevronDown className="size-3" />
            </span>
          </div>
          <div>
            <div className="text-[11px] font-medium text-zinc-500">Salary</div>
            <div className="text-[12.5px] text-zinc-800">€78,000–92,000</div>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
