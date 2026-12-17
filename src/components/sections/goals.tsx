"use client";

import { Fragment } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowRight, Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "Why you should choose us": a comparison of Hunter against the common ways
 * people automate or run a job search. Compares kinds of tools, not named
 * companies, so every claim describes the typical approach.
 */

type Mark = "yes" | "no" | "part";
type Cell = Mark | { mark: Mark; note: string };

const COLUMNS = [
  { key: "hunter", name: "Hunter", sub: "Honest agent" },
  { key: "bots", name: "Auto-apply bots", sub: "Mass applying" },
  { key: "writers", name: "AI resume writers", sub: "Drafting tools" },
  { key: "manual", name: "Doing it yourself", sub: "Job boards by hand" },
] as const;

type Row = { group?: string; label: string; detail: string; cells: [Cell, Cell, Cell, Cell] };

const ROWS: Row[] = [
  {
    group: "Finding the right jobs",
    label: "Reads every posting for you",
    detail: "Requirements, conditions and the closing date, pulled out in seconds.",
    cells: ["yes", { mark: "part", note: "Keyword match" }, "no", { mark: "part", note: "You read it all" }],
  },
  {
    label: "Checks whether you can actually apply",
    detail: "Right to work, location, experience and other hard conditions.",
    cells: ["yes", "no", "no", { mark: "part", note: "If you spot it" }],
  },
  {
    label: "Explains every verdict in plain words",
    detail: "Three answers with reasons, instead of one match percentage.",
    cells: ["yes", { mark: "no", note: "A score" }, { mark: "no", note: "A score" }, "no"],
  },
  {
    label: "Flags scams, fees and closed roles",
    detail: "Doubtful postings are marked with the reason before you spend time.",
    cells: ["yes", "no", "no", { mark: "part", note: "Easy to miss" }],
  },
  {
    group: "Writing the application",
    label: "Writes only from facts you confirmed",
    detail: "Every line traces back to a fact. Nothing is invented to fit.",
    cells: ["yes", "no", { mark: "no", note: "Can invent" }, "yes"],
  },
  {
    label: "Asks you instead of guessing",
    detail: "Missing details go to Needs you rather than being filled in.",
    cells: ["yes", "no", "no", "yes"],
  },
  {
    label: "Tailored to each posting",
    detail: "Each resume and answer is written for that specific job.",
    cells: ["yes", { mark: "no", note: "One for all" }, "yes", { mark: "part", note: "If you have time" }],
  },
  {
    group: "Sending and after",
    label: "Sends only with your yes",
    detail: "Approval covers the exact words and the exact destination.",
    cells: ["yes", { mark: "no", note: "Sends in bulk" }, { mark: "part", note: "You send it" }, "yes"],
  },
  {
    label: "Proof of what was sent and confirmed",
    detail: "A copy of what went out and the employer's receipt, kept apart.",
    cells: ["yes", "no", "no", "no"],
  },
  {
    label: "Your data stays yours",
    detail: "Export or delete everything at any time.",
    cells: ["yes", { mark: "part", note: "Varies" }, { mark: "part", note: "Varies" }, "yes"],
  },
];

const TOTALS = [
  { label: "Your time per application", values: ["A quick review", "None, but no control", "Editing each draft", "All of it"] },
];

function MarkIcon({ mark, onBlue }: { mark: Mark; onBlue?: boolean }) {
  if (mark === "yes")
    return (
      <span className={cn("grid size-6 place-items-center rounded-full", onBlue ? "bg-white text-[#2563eb]" : "bg-blue-50 text-blue-600")}>
        <Check className="size-3.5" strokeWidth={3} />
      </span>
    );
  if (mark === "part")
    return (
      <span className="grid size-6 place-items-center rounded-full bg-amber-50 text-amber-600">
        <Minus className="size-3.5" strokeWidth={3} />
      </span>
    );
  return (
    <span className="grid size-6 place-items-center rounded-full bg-zinc-100 text-zinc-400">
      <X className="size-3.5" strokeWidth={3} />
    </span>
  );
}

function CellView({ cell, hunter }: { cell: Cell; hunter: boolean }) {
  const mark = typeof cell === "string" ? cell : cell.mark;
  const note = typeof cell === "string" ? null : cell.note;
  const label = mark === "yes" ? "Yes" : mark === "part" ? "Partly" : "No";
  return (
    <div className="flex flex-col items-center gap-1.5">
      <MarkIcon mark={mark} onBlue={hunter} />
      <span className={cn("text-[11px] leading-tight", hunter ? "text-white/80" : "text-zinc-400", !note && "sr-only")}>
        {note ?? label}
      </span>
    </div>
  );
}

export function Goals() {
  const colW = "w-[150px] min-w-[130px]";

  return (
    <section id="goals" className="scroll-mt-24 bg-white px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-[1040px]">
        {/* header */}
        <div className="flex items-start justify-between gap-6">
          <div className="flex flex-wrap gap-2">
            {["Why Hunter", "Compared"].map((t) => (
              <span key={t} className="rounded-full border border-blue-600/30 bg-blue-50/60 px-4 py-1.5 text-[13px] text-blue-700">
                {t}
              </span>
            ))}
          </div>
          <a
            href="#faq"
            aria-label="Skip to the questions"
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#2563eb] text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-[#1d4ed8]"
          >
            <ArrowDown className="size-5" />
          </a>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="mt-8 text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-zinc-950">
            Why you should choose us
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-zinc-500">
            Other tools save you time by taking away your control, or keep you in control by taking all your time.
            Hunter is built to do both: it does the reading and the writing, and you keep every decision.
          </p>
        </motion.div>

        {/* table */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 overflow-x-auto rounded-[28px] border border-black/[0.07] bg-[#f6f6f7] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
        >
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
            <caption className="sr-only">Hunter compared with other ways to run a job search</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-[#f6f6f7] p-5 align-bottom">
                  <span className="text-[12px] font-normal tracking-[0.14em] text-zinc-400 uppercase">What you get</span>
                </th>
                {COLUMNS.map((c, i) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      colW,
                      "px-3 pt-6 pb-5 text-center align-bottom",
                      i === 0 && "rounded-t-[20px] bg-[#2563eb] shadow-[0_-10px_30px_-12px_rgba(37,99,235,0.5)]",
                    )}
                  >
                    <span className={cn("block text-[15px] font-semibold tracking-[-0.01em]", i === 0 ? "text-white" : "text-zinc-900")}>
                      {c.name}
                    </span>
                    <span className={cn("mt-0.5 block text-[11px] font-normal", i === 0 ? "text-white/70" : "text-zinc-400")}>
                      {c.sub}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, r) => (
                <Fragment key={row.label}>
                  {row.group && (
                    <tr>
                      <td colSpan={1} className="sticky left-0 z-10 bg-[#f6f6f7] px-5 pt-6 pb-2">
                        <span className="text-[11px] font-medium tracking-[0.14em] text-blue-600 uppercase">{row.group}</span>
                      </td>
                      <td className="bg-[#2563eb]" />
                      <td colSpan={3} />
                    </tr>
                  )}
                  <motion.tr
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.45, delay: 0.03 * r, ease: [0.22, 1, 0.36, 1] }}
                    className="group"
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 min-w-[170px] rounded-l-2xl bg-[#f6f6f7] px-5 py-4 font-normal transition-colors group-hover:bg-white"
                    >
                      <span className="block text-[14px] font-medium text-zinc-900">{row.label}</span>
                      <span className="mt-0.5 block max-w-[300px] text-[12px] leading-snug text-zinc-500 max-sm:hidden">{row.detail}</span>
                    </th>
                    {row.cells.map((cell, i) => (
                      <td
                        key={COLUMNS[i].key}
                        className={cn(
                          "px-3 py-4 text-center transition-colors",
                          i === 0 ? "bg-[#2563eb]" : "group-hover:bg-white",
                          i === 3 && "rounded-r-2xl",
                        )}
                      >
                        <CellView cell={cell} hunter={i === 0} />
                      </td>
                    ))}
                  </motion.tr>
                </Fragment>
              ))}

              {/* time row */}
              {TOTALS.map((t) => (
                <tr key={t.label}>
                  <th scope="row" className="sticky left-0 z-10 bg-[#f6f6f7] px-5 pt-6 pb-4 font-normal">
                    <span className="block text-[14px] font-medium text-zinc-900">{t.label}</span>
                  </th>
                  {t.values.map((v, i) => (
                    <td key={v} className={cn("px-3 pt-6 pb-4 text-center text-[13px]", i === 0 ? "bg-[#2563eb] font-semibold text-white" : "text-zinc-500")}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}

              {/* call to action */}
              <tr>
                <td className="sticky left-0 z-10 bg-[#f6f6f7]" />
                <td className="rounded-b-[20px] bg-[#2563eb] px-3 pt-2 pb-5 text-center shadow-[0_20px_40px_-18px_rgba(37,99,235,0.6)]">
                  <a
                    href="#start"
                    className="group/btn inline-flex items-center whitespace-nowrap gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-medium text-[#2563eb] shadow-sm transition hover:bg-blue-50"
                  >
                    Start hunting <ArrowRight className="size-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                  </a>
                </td>
                <td colSpan={3} />
              </tr>
            </tbody>
          </table>
        </motion.div>

        {/* legend */}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 px-2 text-[12px] text-zinc-400">
          <span className="flex items-center gap-1.5"><MarkIcon mark="yes" /> Yes</span>
          <span className="flex items-center gap-1.5"><MarkIcon mark="part" /> Partly or sometimes</span>
          <span className="flex items-center gap-1.5"><MarkIcon mark="no" /> No</span>
          <span className="sm:ml-auto">Compares typical approaches. Individual tools vary.</span>
        </div>
      </div>
    </section>
  );
}
