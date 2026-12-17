import { Check, X, Minus } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/sections/section-heading";

const COLUMNS = [
  {
    q: "Can you apply?",
    a: "Yes, with one condition",
    tone: "text-emerald-700",
    rows: [
      { ok: true, t: "Work rights in the EU" },
      { ok: true, t: "Portfolio link available" },
      { ok: null, t: "Must start within 6 weeks" },
    ],
  },
  {
    q: "Does it suit what you want?",
    a: "Mostly",
    tone: "text-amber-700",
    rows: [
      { ok: true, t: "Salary in your range" },
      { ok: true, t: "Remote-first team" },
      { ok: false, t: "On-site 2 days a month" },
    ],
  },
  {
    q: "What can your facts back?",
    a: "9 of 11 requirements",
    tone: "text-zinc-900",
    rows: [
      { ok: true, t: "Design systems, 4 facts" },
      { ok: true, t: "Research, 3 facts" },
      { ok: false, t: "Motion design, no facts" },
    ],
  },
];

function Mark({ ok }: { ok: boolean | null }) {
  if (ok === true) return <Check className="size-3.5 shrink-0 text-emerald-600" />;
  if (ok === false) return <X className="size-3.5 shrink-0 text-rose-500" />;
  return <Minus className="size-3.5 shrink-0 text-amber-500" />;
}

export function Answers() {
  return (
    <section id="answers" className="scroll-mt-24 px-2 sm:px-3">
      <div className="relative overflow-hidden rounded-[28px] bg-[#f4f4f4] px-6 py-28">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-sky-200/40 blur-3xl" />
        <div className="relative mx-auto max-w-6xl">
          <SectionHeading eyebrow="Three answers" title="No score. Three plain answers.">
            A single match percentage hides the reason. Hunter answers each question on its own, and
            shows you exactly why.
          </SectionHeading>

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {COLUMNS.map((c, i) => (
              <Reveal
                key={c.q}
                delay={i * 0.08}
                className="rounded-3xl bg-white p-6 shadow-[0_20px_50px_-30px_rgba(30,64,140,0.35)] ring-1 ring-zinc-200/70"
              >
                <div className="text-[13px] text-zinc-500">{c.q}</div>
                <div className={`mt-1 text-xl font-semibold tracking-tight ${c.tone}`}>{c.a}</div>
                <ul className="mt-5 space-y-2.5 border-t border-zinc-100 pt-5">
                  {c.rows.map((r) => (
                    <li key={r.t} className="flex items-center gap-2.5 text-[13px] text-zinc-600">
                      <Mark ok={r.ok} />
                      {r.t}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
