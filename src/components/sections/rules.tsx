import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/sections/section-heading";

const RULES = [
  { t: "Nothing unsupported is written.", d: "Every line of every application traces back to a fact you confirmed." },
  { t: "Nothing is sent without a live approval.", d: "Of exactly that content, to exactly that destination." },
  { t: "No success is claimed without evidence.", d: "“Sent” needs a copy. “Confirmed” needs a receipt." },
  { t: "Your records are yours alone.", d: "Every query is scoped to one person. Export or delete everything at any time." },
];

export function Rules() {
  return (
    <section id="rules" className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-28">
      <SectionHeading eyebrow="Principles" title="Four rules Hunter never breaks." />
      <div className="mt-14 grid overflow-hidden rounded-3xl ring-1 ring-zinc-200/70 sm:grid-cols-2">
        {RULES.map((r, i) => (
          <Reveal
            key={r.t}
            delay={i * 0.06}
            className="group relative border-zinc-200/70 bg-white p-8 transition-colors hover:bg-zinc-50 max-sm:border-b sm:odd:border-r sm:[&:nth-child(-n+2)]:border-b"
          >
            <div className="font-mono text-sm text-sky-600">0{i + 1}</div>
            <h3 className="mt-6 text-xl font-semibold tracking-tight text-zinc-900">{r.t}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-zinc-500">{r.d}</p>
          </Reveal>
        ))}
      </div>
      <Reveal className="mx-auto mt-8 max-w-xl text-center text-[13px] text-zinc-400">
        And never: automation on sites that forbid it, your passwords, cookies or CAPTCHA tricks.
        Hunter prepares, you submit, and the record says so.
      </Reveal>
    </section>
  );
}
