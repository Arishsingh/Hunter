import { Fingerprint, Check, RotateCcw, FileText, Mail } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/sections/section-heading";

export function Approval() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-28 md:grid-cols-2">
      <div>
        <SectionHeading align="left" eyebrow="Your approval" title="Nothing leaves without your yes.">
          You approve the exact content and the exact destination. Hunter fingerprints both, so if
          anything changes afterwards, it stops and asks again.
        </SectionHeading>
        <Reveal delay={0.1}>
          <ul className="mt-8 space-y-3 text-[14px] text-zinc-600">
            {[
              "Select any line to see the fact behind it",
              "Confirm the weighty answers one by one",
              "Questions it can’t answer truthfully go to “Needs you”",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="grid size-5 place-items-center rounded-full bg-zinc-900 text-white">
                  <Check className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <Reveal delay={0.1} className="relative">
        <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-sky-200/50 via-indigo-100/40 to-transparent blur-2xl" />
        <div className="rounded-3xl bg-zinc-50 p-2 ring-1 ring-zinc-200/60">
          <div className="space-y-4 rounded-[18px] bg-white p-5 ring-1 ring-zinc-200/60">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-violet-500 text-sm font-semibold text-white">F</span>
              <div>
                <div className="text-[14px] font-semibold text-zinc-900">Fernway Studio</div>
                <div className="flex items-center gap-1 text-[12px] text-zinc-400">
                  <Mail className="size-3" /> careers portal · practice employer
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 p-3 text-[12px] text-zinc-600">
              <div className="flex items-center gap-2 font-medium text-zinc-800"><FileText className="size-3.5" /> Resume · 1 page</div>
              <p>Led the redesign of a three-step checkout used by 40k shoppers a month.</p>
              <p>
                Built and maintained a design system of{" "}
                <del className="text-rose-500">120</del> <ins className="rounded bg-emerald-50 px-1 text-emerald-700 no-underline">140</ins>{" "}
                components.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 p-3">
                <div className="text-[11px] text-zinc-400">You approved</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-[12px] text-zinc-400 line-through">
                  <Fingerprint className="size-3.5" /> 7c2a·91e4
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                <div className="text-[11px] text-amber-700">Content changed</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-[12px] text-amber-800">
                  <Fingerprint className="size-3.5" /> 3f80·0b6d
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-zinc-950 px-4 py-3 text-white">
              <span className="flex items-center gap-2 text-[12px] text-white/70">
                <RotateCcw className="size-3.5" /> Approval lapsed. Review the change
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 text-[12px] font-medium text-zinc-900">Re-approve</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
