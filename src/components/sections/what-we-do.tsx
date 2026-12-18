import Image from "next/image";
import { ArrowRight, Check, Fingerprint, Lock } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

/**
 * "What we do": a bento grid in the style of the LUXURA reference.
 * Light grey section, soft grey cards, black lead-in text that fades to grey,
 * and a visual in each card. All visuals are built in code.
 */

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex rounded-full bg-zinc-200/70 px-5 py-1.5 text-[11px] font-medium tracking-[0.18em] text-zinc-500 uppercase">
      {children}
    </span>
  );
}

/** Black lead-in, then the rest of the sentence in soft grey. */
function Line({ strong, soft, className }: { strong: string; soft?: string; className?: string }) {
  return (
    <p className={cn("text-[clamp(1.15rem,1.7vw,1.45rem)] leading-[1.2] font-medium tracking-[-0.02em] text-zinc-950", className)}>
      {strong}
      {soft && <span className="text-zinc-400"> {soft}</span>}
    </p>
  );
}

/** Fine border with a white inner highlight: the "premium edge" on every box. */
const EDGE = "border border-black/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_0_0_1px_rgba(255,255,255,0.55)]";
const card = cn("relative overflow-hidden rounded-[22px] bg-[#f3f3f3]", EDGE);

/* ── visuals ─────────────────────────────────────────────── */

/** One of the glass illustrations, shown as a soft rounded tile. */
function Tile({ src, className, imgClassName }: { src: string; className?: string; imgClassName?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[18px] bg-[#f3f4f8]", EDGE, className)}>
      <Image
        src={src}
        alt=""
        fill
        sizes="(min-width: 768px) 360px, 90vw"
        className={cn("object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]", imgClassName)}
      />
    </div>
  );
}

/* ── section ─────────────────────────────────────────────── */

export function WhatWeDo() {
  return (
    <section id="what" className="scroll-mt-24 bg-white px-4 py-28 sm:px-6">
      <Reveal className="mx-auto max-w-2xl text-center">
        <Pill>What we do</Pill>
        <h2 className="mt-5 text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-zinc-950">
          Why job hunters choose HUNTER
        </h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-zinc-500">
          Honest applications and careful checks that set a new standard for how you look for work.
        </p>
      </Reveal>

      <div className="mx-auto mt-16 grid max-w-[1040px] gap-2.5 md:grid-cols-[1fr_1.05fr_1.05fr] md:grid-rows-[auto_auto]">
        {/* tall left card */}
        <Reveal className={cn(card, "group flex flex-col p-3.5 md:row-span-2")}>
          <div className="relative aspect-[4/3.3]">
            <Tile src="/images/what/folder-black.jpg" className="absolute inset-0" imgClassName="object-[50%_52%]" />
            <div className="absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-zinc-950 px-2.5 py-1 text-[10px] font-medium text-white shadow-lg">
              <Check className="size-3" /> Every line backed
            </div>
          </div>
          <div className="flex flex-1 flex-col px-3 pt-6 pb-3">
            <Line strong="Writes only from facts you've confirmed, so every line of your resume holds up." />
            <a
              href="/login"
              className="group/btn mt-auto inline-flex w-fit items-center gap-3 rounded-full bg-zinc-950 py-1.5 pr-1.5 pl-5 text-[13px] font-medium text-white transition-colors hover:bg-zinc-800 max-md:mt-8"
            >
              Start hunting
              <span className="grid size-8 place-items-center rounded-full bg-white text-zinc-950 transition-transform group-hover/btn:translate-x-0.5">
                <ArrowRight className="size-4" />
              </span>
            </a>
          </div>
        </Reveal>

        {/* top middle: photo card */}
        <Reveal delay={0.08} className={cn(card, "group flex min-h-[250px] flex-col")}>
          <div className="relative h-44 shrink-0 p-2.5 pb-0">
            <Tile src="/images/what/folder-blue.jpg" className="h-full" imgClassName="object-[50%_45%]" />
            <div className="absolute right-5 bottom-3 flex items-center gap-2 rounded-xl bg-white/90 px-3 py-1.5 shadow-lg ring-1 ring-white backdrop-blur">
              <span className="text-[10.5px] text-zinc-500">Can you apply?</span>
              <span className="flex items-center gap-1 text-[12px] font-semibold text-emerald-600">
                <Check className="size-3.5" /> Yes
              </span>
            </div>
          </div>
          <div className="mt-auto px-5 pt-5 pb-5">
            <Line strong="Reads every posting" soft="so you never have to guess." />
          </div>
        </Reveal>

        {/* top right: stat card */}
        <Reveal delay={0.16} className={cn(card, "group flex min-h-[250px] items-end justify-between p-5")}>
          <div>
            <div className="text-[clamp(2.6rem,4vw,3.4rem)] leading-none font-normal tracking-[-0.04em] text-zinc-950">0</div>
            <div className="mt-2 max-w-[11rem] text-[11.5px] leading-snug text-zinc-500">
              Applications sent without your approval.
            </div>
          </div>
          <Tile src="/images/what/folder-purple.jpg" className="absolute top-3 right-3 size-36" />
          <div className="relative flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 font-mono text-[9.5px] text-zinc-500 ring-1 ring-zinc-200">
            <Fingerprint className="size-3" /> 7c2a·91e4
          </div>
        </Reveal>

        {/* wide bottom card */}
        <Reveal
          delay={0.24}
          className={cn(card, "group grid min-h-[250px] grid-cols-1 md:col-span-2 md:grid-cols-[1fr_1.15fr]")}
        >
          <div className="flex items-end p-5 md:pb-6">
            <Line strong="Checks every job" soft="for scams, conditions and closed roles before you spend a minute on it." />
          </div>
          <div className="relative min-h-56 p-3 md:pl-0">
            <Tile src="/images/what/card-orange.jpg" className="h-full min-h-52" imgClassName="object-[50%_50%]" />
          </div>
        </Reveal>
      </div>

      <Reveal delay={0.1} className="mx-auto mt-6 flex max-w-[1040px] items-center justify-center gap-2 text-[12px] text-zinc-400">
        <Lock className="size-3.5" /> Nothing leaves Hunter until you approve the exact words.
      </Reveal>
    </section>
  );
}
