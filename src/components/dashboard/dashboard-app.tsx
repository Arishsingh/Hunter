"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { BadgeCheck, Bell, ChevronRight, Briefcase, Building2, CalendarDays, Clock, House, LogOut, Plus, Search, Send, Settings, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Schedule } from "./schedule";
import { NavProvider, useLive, type View } from "./client";
import { ApplicationsSection } from "./sections/applications";
import { CompaniesSection } from "./sections/companies";
import { FactsSection } from "./sections/facts";
import { EMPTY_FORM, JobForm, JobsSection, type JobFormValue } from "./sections/jobs";
import { OverviewSection } from "./sections/overview";
import { Widgets } from "./widgets";

export type DashboardUser = { name: string; email: string; picture: string | null };

type Item = { id: string; label: string; icon: ComponentType<{ className?: string }> };

/** The icon rail: every section that works today. */
const RAIL: Item[] = [
  { id: "overview", label: "Overview", icon: House },
  { id: "jobs", label: "Jobs", icon: Briefcase },
  { id: "applications", label: "Applications", icon: Send },
  { id: "facts", label: "Your facts", icon: BadgeCheck },
  { id: "schedule", label: "Schedule", icon: Clock },
  { id: "companies", label: "Companies", icon: Building2 },
];
const SETTINGS: Item = { id: "settings", label: "Settings", icon: Settings };
const VIEWS = [...RAIL, SETTINGS];

const panel = "rounded-[26px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04]";

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-[22px]" aria-hidden>
      <path d="M16 2.5 27.7 9.25v13.5L16 29.5 4.3 22.75V9.25Z" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="11" y="12.5" width="2.2" height="7" rx="1.1" fill="#2563eb" />
      <rect x="14.9" y="10.5" width="2.2" height="11" rx="1.1" fill="#2563eb" />
      <rect x="18.8" y="12.5" width="2.2" height="7" rx="1.1" fill="#2563eb" />
    </svg>
  );
}

function Avatar({ user, className }: { user: DashboardUser; className?: string }) {
  if (user.picture)
    // eslint-disable-next-line @next/next/no-img-element -- Google profile photo, served by Google
    return <img src={user.picture} alt="" referrerPolicy="no-referrer" className={cn("rounded-full object-cover", className)} />;
  return <span className={cn("grid place-items-center rounded-full bg-[#2563eb] font-semibold text-white", className)}>{user.name[0]?.toUpperCase()}</span>;
}

/** A round icon button, white, or black when it's the section you're in. */
function Round({ label, on, onClick, children, className }: { label: string; on?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-current={on ? "page" : undefined}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full transition-colors",
        on ? "bg-[#2563eb] text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,0.7)]" : "bg-white text-zinc-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] ring-1 ring-black/[0.04] hover:text-zinc-950",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Your photo; click it for your name, email, settings and Sign out. */
function AccountMenu({ user, placement, onSettings, className }: { user: DashboardUser; placement: "side" | "below"; onSettings: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Your account"
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn("block rounded-full ring-2 ring-white transition-shadow", open ? "shadow-[0_0_0_4px_rgba(37,99,235,0.25)]" : "hover:shadow-[0_0_0_4px_rgba(37,99,235,0.15)]")}
      >
        <Avatar user={user} className="size-11 text-[15px]" />
      </button>
      <span className="sr-only" data-testid="user-name">
        {user.name}
      </span>
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute z-50 w-[248px] rounded-2xl bg-white p-1.5 shadow-[0_18px_40px_-12px_rgba(16,24,40,0.25)] ring-1 ring-black/[0.06]",
            placement === "side" ? "bottom-0 left-[calc(100%+10px)]" : "top-[calc(100%+8px)] right-0",
          )}
        >
          <div className="flex items-center gap-3 px-2.5 pt-2 pb-3">
            <Avatar user={user} className="size-9 text-[13px]" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-zinc-950">{user.name}</p>
              <p className="truncate text-[12px] text-zinc-500">{user.email}</p>
            </div>
          </div>
          <div className="mx-1 h-px bg-zinc-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSettings();
            }}
            className="mt-1 flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-[13px] text-zinc-700 hover:bg-zinc-50"
          >
            <Settings className="size-4 text-zinc-500" /> Settings
            <ChevronRight className="ml-auto size-3.5 text-zinc-300" />
          </button>
          <form action="/auth/logout" method="post">
            <button type="submit" role="menuitem" className="flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-[13px] font-medium text-red-600 hover:bg-red-50">
              <LogOut className="size-4" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function DashboardApp({ user }: { user: DashboardUser }) {
  return <NavProvider>{(n) => <Shell user={user} view={VIEWS.some((i) => i.id === n.view) ? n.view : "jobs"} go={n.go} />}</NavProvider>;
}

function Shell({ user, view, go }: { user: DashboardUser; view: string; go: (v: View, id?: number | null) => void }) {
  const [query, setQuery] = useState("");
  const [newJob, setNewJob] = useState<JobFormValue | null>(null);
  const needs = useLive<{ needs: unknown[] }>("/api/overview").data?.needs.length ?? 0;
  const first = (user.name.split(" ")[0] || "there").replace(/^./, (c) => c.toUpperCase());
  const current = VIEWS.find((i) => i.id === view)!;
  const compose = () => setNewJob({ ...EMPTY_FORM });

  const content =
    view === "jobs" ? (
      <JobsSection query={query} onNewJob={compose} />
    ) : (
      <div className={cn(panel, "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden")}>
        {view === "overview" ? (
          <OverviewSection firstName={first} />
        ) : view === "applications" ? (
          <ApplicationsSection />
        ) : view === "facts" ? (
          <FactsSection />
        ) : view === "schedule" ? (
          <Schedule />
        ) : view === "companies" ? (
          <CompaniesSection />
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div>
              <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-zinc-100 text-zinc-700">
                <current.icon className="size-5" />
              </span>
              <h1 className="text-[18px] font-medium text-zinc-950">{current.label}</h1>
              <p className="mt-1 text-[13.5px] text-zinc-500">This part of Hunter is coming soon.</p>
            </div>
          </div>
        )}
      </div>
    );

  return (
    <div className="relative flex h-svh flex-col gap-3 overflow-hidden bg-[#f2f4f7] p-2.5 sm:p-3 md:flex-row">
      {/* soft pastel light, like the reference */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_0%_0%,#dce8f7_0%,transparent_70%),radial-gradient(45%_40%_at_100%_0%,#f6e4ea_0%,transparent_70%),radial-gradient(60%_50%_at_60%_100%,#e6edf6_0%,transparent_70%)]"
      />

      {/* icon rail */}
      <aside className="relative z-30 flex shrink-0 items-center gap-2.5 max-md:order-last max-md:justify-between max-md:overflow-x-auto max-md:rounded-full max-md:bg-white/70 max-md:p-1.5 max-md:backdrop-blur md:w-11 md:flex-col md:gap-3 [&::-webkit-scrollbar]:hidden">
        <button type="button" onClick={() => go("overview")} aria-label="Hunter home" className="grid size-11 shrink-0 place-items-center rounded-full bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] ring-1 ring-black/[0.04] max-md:hidden">
          <Logo />
        </button>
        <nav aria-label="Main menu" className="contents">
          <ul className="flex items-center gap-2.5 md:mt-[52px] md:flex-col md:gap-3">
            {RAIL.map((i) => (
              <li key={i.id}>
                <Round label={i.label} on={view === i.id} onClick={() => go(i.id)}>
                  <i.icon className="size-[18px]" />
                </Round>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2.5 md:mt-auto md:flex-col md:gap-3">
          <Round label="Settings" on={view === "settings"} onClick={() => go("settings")} className="max-md:hidden">
            <Settings className="size-[18px]" />
          </Round>
          <AccountMenu user={user} placement="side" onSettings={() => go("settings")} className="max-md:hidden" />
        </div>
      </aside>

      <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        {/* top bar */}
        <header className="flex items-center gap-2">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-4 shadow-[0_1px_2px_rgba(16,24,40,0.05)] ring-1 ring-black/[0.04] sm:max-w-[300px]">
            <Search className="size-4 shrink-0 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (view !== "jobs") go("jobs");
              }}
              placeholder="Search jobs"
              aria-label="Search jobs"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-zinc-900 outline-none placeholder:text-zinc-400"
            />
            {query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-zinc-400 hover:text-zinc-900">
                <X className="size-4" />
              </button>
            ) : (
              <SlidersHorizontal className="size-4 shrink-0 text-zinc-400" />
            )}
          </label>

          <div className="ml-auto flex items-center gap-2">
            <Round label={needs ? `${needs} things need you` : "Nothing needs you"} onClick={() => go("overview")} className="max-sm:hidden">
              <Bell className="size-[18px]" />
              {needs > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#2563eb] px-1 text-[10px] font-semibold text-white ring-2 ring-white">{needs}</span>}
            </Round>
            <Round label="Schedule" onClick={() => go("schedule")} className="max-sm:hidden">
              <CalendarDays className="size-[18px]" />
            </Round>
            <Round label="Your facts" onClick={() => go("facts")} className="max-sm:hidden">
              <BadgeCheck className="size-[18px]" />
            </Round>
            <AccountMenu user={user} placement="below" onSettings={() => go("settings")} className="md:hidden" />
            <button
              type="button"
              onClick={compose}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#2563eb] pr-5 pl-4 text-[13.5px] font-medium text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.75)] transition-colors hover:bg-[#1d4ed8]"
            >
              <Plus className="size-4" /> New job
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 gap-3">
          <main className="flex min-h-0 min-w-0 flex-1 flex-col">{content}</main>
          <Widgets className="hidden w-[290px] shrink-0 xl:flex" onNewJob={compose} />
        </div>
      </div>

      <JobForm form={newJob} setForm={setNewJob} onSaved={(id) => go("jobs", id)} />
    </div>
  );
}
