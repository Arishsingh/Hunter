"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ── talking to the Hunter API ─────────────────────────────── */

const CHANGED = "hunter:changed";

/** The session ran out: a full page load to sign in again (it also drops all client state). */
const toLogin = () => {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload is wanted here
  location.href = "/login?next=/dashboard";
};

export async function send<T = unknown>(method: "POST" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) {
    toLogin();
    throw new Error("Sign in again");
  }
  const data = res.status === 204 ? undefined : await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Something went wrong (${res.status})`);
  // tell every live view (job list, widgets) that something changed
  dispatchEvent(new Event(CHANGED));
  return data as T;
}

/** Loads JSON from the API; `reload` fetches again, `set` replaces it after a save. */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<{ url: string | null; data: T | null; error: string | null }>({ url: null, data: null, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) return;
    let live = true;
    (async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 401) {
          toLogin();
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Couldn't load (${res.status})`);
        if (live) setState({ url, data, error: null });
      } catch (e) {
        if (live) setState((s) => ({ ...s, url, error: (e as Error).message }));
      }
    })();
    return () => {
      live = false;
    };
  }, [url, tick]);

  const fresh = state.url === url;
  return {
    data: fresh ? state.data : null,
    error: fresh ? state.error : null,
    loading: !fresh,
    reload: useCallback(() => setTick((t) => t + 1), []),
    set: useCallback((data: T) => setState((s) => ({ ...s, data })), []),
  };
}

/** Like useApi, and loads again whenever anything is saved anywhere in the dashboard. */
export function useLive<T>(url: string | null) {
  const api = useApi<T>(url);
  const { reload } = api;
  useEffect(() => {
    addEventListener(CHANGED, reload);
    return () => removeEventListener(CHANGED, reload);
  }, [reload]);
  return api;
}

/* ── moving between sections ───────────────────────────────── */

export type View = string;
type Nav = { view: View; id: number | null; go: (view: View, id?: number | null) => void };
const NavContext = createContext<Nav>({ view: "overview", id: null, go: () => {} });
export const useNav = () => useContext(NavContext);

const parseHash = (): { view: View; id: number | null } => {
  const [view, id] = location.hash.replace(/^#/, "").split("/");
  return { view: view || "overview", id: id && /^\d+$/.test(id) ? Number(id) : null };
};

/** The section and record on screen live in the address (#jobs/12), so reload and back work. */
export function NavProvider({ children }: { children: (nav: Nav) => ReactNode }) {
  const [loc, setLoc] = useState<{ view: View; id: number | null }>({ view: "overview", id: null });
  useEffect(() => {
    const sync = () => setLoc(parseHash());
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  const go = useCallback((view: View, id: number | null = null) => {
    const hash = `#${view}${id != null ? `/${id}` : ""}`;
    if (location.hash !== hash) history.pushState(null, "", hash);
    setLoc({ view, id });
  }, []);
  const nav = { ...loc, go };
  return <NavContext value={nav}>{children(nav)}</NavContext>;
}

/* ── small shared UI ───────────────────────────────────────── */

export const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-[#2563eb]/50 focus:ring-[3px] focus:ring-[#2563eb]/10 disabled:bg-zinc-50";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[12.5px] font-medium text-zinc-700">{label}</span>
      {children}
      {hint && <span className="text-[11.5px] text-zinc-400">{hint}</span>}
    </label>
  );
}

export function Btn({
  children,
  variant = "dark",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "dark" | "light" | "ghost" | "danger" | "blue" }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50",
        variant === "dark" && "bg-[#2563eb] text-white shadow-[0_6px_16px_-8px_rgba(37,99,235,0.7)] hover:bg-[#1d4ed8]",
        variant === "blue" && "bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
        variant === "light" && "bg-zinc-100 text-zinc-800 hover:bg-zinc-200",
        variant === "ghost" && "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
        variant === "danger" && "text-red-600 hover:bg-red-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SectionHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3 px-5 pt-6 pb-5 sm:px-8">
      <div className="min-w-0 flex-1">
        <h1 className="text-[clamp(1.3rem,2.2vw,1.6rem)] font-medium tracking-[-0.02em] text-zinc-950">{title}</h1>
        {sub && <p className="mt-1 text-[13.5px] text-zinc-500">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Empty({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="grid flex-1 place-items-center p-8 text-center">
      <div className="max-w-sm">
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-600">{icon}</span>
        <h2 className="text-[17px] font-medium text-zinc-950">{title}</h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-500">{text}</p>
        {children && <div className="mt-5 flex justify-center gap-2">{children}</div>}
      </div>
    </div>
  );
}

export const Loading = () => (
  <div className="flex flex-1 flex-col gap-3 p-8">
    {[0, 1, 2].map((i) => (
      <div key={i} className="h-16 animate-pulse rounded-xl bg-zinc-100" />
    ))}
  </div>
);

export const ErrorNote = ({ text, retry }: { text: string; retry?: () => void }) => (
  <div role="alert" className="m-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13.5px] text-red-700">
    {text}
    {retry && (
      <Btn variant="light" onClick={retry}>
        Try again
      </Btn>
    )}
  </div>
);

const STAGE_STYLE: Record<string, string> = {
  draft: "bg-zinc-100 text-zinc-700",
  ready: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  approved: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  sent: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  interview: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  offer: "bg-emerald-600 text-white",
  rejected: "bg-red-50 text-red-700 ring-1 ring-red-200",
  withdrawn: "bg-zinc-100 text-zinc-500",
};
export const STAGE_LABEL: Record<string, string> = {
  draft: "Draft",
  ready: "Ready to approve",
  approved: "Approved",
  sent: "Sent",
  interview: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};
export const StageBadge = ({ stage, className }: { stage: string; className?: string }) => (
  <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium", STAGE_STYLE[stage], className)}>{STAGE_LABEL[stage] ?? stage}</span>
);

export const fmtDay = (d: string | null) =>
  d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
export const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (m < 48 * 60) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
};

const MARK_TONES = ["bg-[#e8e1fb] text-[#5b3fc4]", "bg-[#dcefff] text-[#1f6fb8]", "bg-[#ffe7d1] text-[#b45d12]", "bg-[#d9f5e3] text-[#1d7a45]", "bg-[#fde2e7] text-[#b8325a]", "bg-[#e4e7ec] text-[#344054]"];

/** A company's initial in a round, softly coloured mark (same colour for the same company). */
export function CompanyMark({ name, className }: { name: string; className?: string }) {
  let h = 0;
  for (const ch of name.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full font-semibold", MARK_TONES[h % MARK_TONES.length], className)}>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
