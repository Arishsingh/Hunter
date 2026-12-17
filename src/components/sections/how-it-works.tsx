import { Check, Fingerprint, Flag, Upload, CircleDot } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/sections/section-heading";

function Card({ n, title, body, children, delay }: { n: string; title: string; body: string; children: React.ReactNode; delay: number }) {
  return (
    <Reveal delay={delay} className="group flex flex-col rounded-3xl bg-zinc-50 p-2 ring-1 ring-zinc-200/60">
      <div className="relative h-44 overflow-hidden rounded-[18px] bg-white p-4 ring-1 ring-zinc-200/60 transition-transform duration-500 group-hover:-translate-y-0.5">
        {children}
      </div>
      <div className="px-3 pt-4 pb-3">
        <div className="font-mono text-[11px] text-zinc-400">{n}</div>
        <h3 className="mt-1 text-[15px] font-semibold tracking-tight text-zinc-900">{title}</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-500">{body}</p>
      </div>
    </Reveal>
  );
}

const FACTS = [
  { text: "Led checkout redesign, 2023", on: true },
  { text: "5 years of product design", on: true },
  { text: "Fluent in German?", on: false },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-28">
      <SectionHeading eyebrow="How it works" title="From a posting to a sent application, with you at every gate.">
        Hunter does the reading and the writing. You make every decision that matters.
      </SectionHeading>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card n="01" title="Confirm your facts" body="Upload a resume. Everything Hunter finds is a suggestion until you tick it." delay={0}>
          <div className="mb-3 flex items-center gap-1.5 text-[10px] text-zinc-400"><Upload className="size-3" /> resume.pdf · 38 found</div>
          <ul className="space-y-2">
            {FACTS.map((f) => (
              <li key={f.text} className="flex items-center gap-2 text-[11px] text-zinc-700">
                <span className={f.on ? "grid size-4 place-items-center rounded bg-zinc-900 text-white" : "size-4 rounded border border-dashed border-zinc-300"}>
                  {f.on && <Check className="size-3" />}
                </span>
                <span className={f.on ? "" : "text-zinc-400 italic"}>{f.text}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card n="02" title="Read the job" body="Paste a posting. Hunter checks entry conditions, closed roles and likely scams." delay={0.08}>
          <div className="space-y-1.5 text-[11px] leading-relaxed text-zinc-500">
            <div className="h-2 w-3/4 rounded bg-zinc-100" />
            <div>
              Requires <mark className="rounded bg-amber-100 px-1 text-amber-800">7+ years</mark> in product design and
              <mark className="ml-1 rounded bg-sky-100 px-1 text-sky-800">EU work rights</mark>.
            </div>
            <div className="h-2 w-2/3 rounded bg-zinc-100" />
            <div className="h-2 w-1/2 rounded bg-zinc-100" />
          </div>
          <span className="absolute right-4 bottom-4 flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-600/15">
            <Flag className="size-3" /> 2 years short
          </span>
        </Card>

        <Card n="03" title="Approve the exact words" body="Your approval is tied to a fingerprint. Change a single word and it lapses." delay={0.16}>
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded bg-zinc-100" />
            <div className="h-2 w-5/6 rounded bg-zinc-100" />
            <div className="h-2 w-4/6 rounded bg-zinc-100" />
          </div>
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-xl bg-zinc-950 px-3 py-2 text-white">
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-white/60"><Fingerprint className="size-3.5" />7c2a·91e4</span>
            <span className="text-[11px] font-medium">Approve</span>
          </div>
        </Card>

        <Card n="04" title="Send, then verify" body="“Sent” and “confirmed” are separate, and each one comes with its evidence." delay={0.24}>
          <ol className="relative space-y-4 pl-5 text-[11px]">
            <span className="absolute top-1.5 bottom-1.5 left-[5px] w-px bg-zinc-200" />
            <li className="relative">
              <CircleDot className="absolute top-0.5 -left-5 size-3 text-zinc-900" />
              <div className="font-medium text-zinc-800">Sent</div>
              <div className="text-zinc-400">10:42 · copy of what went out</div>
            </li>
            <li className="relative">
              <CircleDot className="absolute top-0.5 -left-5 size-3 text-emerald-600" />
              <div className="font-medium text-zinc-800">Confirmed</div>
              <div className="text-zinc-400">10:44 · receipt from employer</div>
            </li>
            <li className="relative">
              <span className="absolute top-1 -left-[19px] size-2.5 rounded-full border border-dashed border-zinc-300 bg-white" />
              <div className="text-zinc-400">Reply · waiting</div>
            </li>
          </ol>
        </Card>
      </div>
    </section>
  );
}
