"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Check, Fingerprint, Link2, Send } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

/**
 * Stacking cards (after the reference recording): each step is a large card
 * that pins in place. As the next card scrolls up over it, the previous one
 * tips backwards and slides up, leaving its lower edge peeking out on top.
 * Styled like the "What we do" bento: soft grey cards, black lead-in text that
 * fades to grey, and one glass illustration with a single chip.
 */

type Step = {
  n: string;
  strong: string;
  soft: string;
  caption: string;
  points: string[];
  image: string;
  imagePos?: string;
  /** Show the whole picture on a matching background instead of filling the tile. */
  contain?: string;
  /** With contain: how much of the tile the picture fills (1 = edge to edge). */
  fit?: number;
  chip: React.ReactNode;
};

/** Fine border with a white inner highlight, shared by cards and tiles. */
const EDGE = "border border-black/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_0_0_1px_rgba(255,255,255,0.55)]";

const chipBase = "flex items-center gap-2 rounded-xl bg-white/90 px-3 py-2 text-[12px] shadow-lg ring-1 ring-white backdrop-blur";

const STEPS: Step[] = [
  {
    n: "01",
    strong: "Reads every posting",
    soft: "and pulls out what the job really asks for.",
    caption: "Experience, skills, right to work, location and the closing date, found in seconds.",
    points: ["Paste a link or the text", "Requirements highlighted", "Closing date flagged"],
    image: "/images/steps/s1.jpg",
    contain: "#fbfbfb",
    fit: 0.95,
    chip: (
      <span className={chipBase}>
        <span className="text-zinc-500">Requirements found</span>
        <span className="font-semibold text-zinc-900">6</span>
      </span>
    ),
  },
  {
    n: "02",
    strong: "Answers three plain questions",
    soft: "instead of hiding the reason behind a score.",
    caption: "Can you apply, does it suit you, and what backs it up. Every answer shows its working.",
    points: ["Can you apply?", "Does it suit you?", "What backs it up?"],
    image: "/images/steps/s2.jpg",
    imagePos: "50% 40%",
    chip: (
      <span className={chipBase}>
        <span className="text-zinc-500">Can you apply?</span>
        <span className="flex items-center gap-1 font-semibold text-emerald-600">
          <Check className="size-3.5" /> Yes
        </span>
      </span>
    ),
  },
  {
    n: "03",
    strong: "Writes only from your facts",
    soft: "so every line of your resume holds up.",
    caption: "Select any line and see the fact behind it. If a fact is missing, Hunter asks you.",
    points: ["Every line linked to a fact", "Gaps go to Needs you", "Nothing made up"],
    image: "/images/steps/s3.jpg",
    contain: "#f5f5f5",
    fit: 0.8,
    chip: (
      <span className={chipBase}>
        <Link2 className="size-3.5 text-blue-600" />
        <span className="text-zinc-500">Fact #12</span>
        <span className="font-medium text-zinc-900">confirmed by you</span>
      </span>
    ),
  },
  {
    n: "04",
    strong: "Sends only with your yes",
    soft: "to exactly the place you approved.",
    caption: "Change one word and the approval lapses. Every send comes back with proof.",
    points: ["Approval tied to a fingerprint", "Sent and confirmed kept apart", "Proof saved for every send"],
    image: "/images/steps/s4.jpg",
    imagePos: "50% 35%",
    chip: (
      <span className="flex items-center gap-2 rounded-xl bg-zinc-950 py-1.5 pr-1.5 pl-3 text-[12px] text-white shadow-lg">
        <Fingerprint className="size-3.5 text-white/60" />
        <span className="font-mono text-white/70">7c2a·91e4</span>
        <span className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-950">
          Approve &amp; send <Send className="size-3" />
        </span>
      </span>
    ),
  },
];

const N = STEPS.length;
/** Gap between a card and the one coming up behind it, in px. */
const GAP = 16;
/** Space under the pinned card; smaller than GAP so the next card stays hidden until it moves. */
const BOTTOM = 12;

function StepCard({ step, i, s }: { step: Step; i: number; s: MotionValue<number> }) {
  // d < 0: waiting below · 0: in place · 0..1: being covered · >1: gone above
  // both directions travel exactly one card height plus GAP, so the incoming
  // card always follows the outgoing one at the same small distance
  const y = useTransform(s, (v) => {
    const d = Math.max(-1, Math.min(v - i, 1.6));
    return `calc(${-d * 100}% - ${d * GAP}px)`;
  });
  const rotateX = useTransform(s, (v) => Math.min(Math.max(v - i, 0), 1) * 38);
  const scale = useTransform(s, (v) => 1 - Math.min(Math.max(v - i, 0), 1) * 0.08);
  const opacity = useTransform(s, (v) => (v - i > 1.25 ? Math.max(0, 1 - (v - i - 1.25) * 4) : 1));

  return (
    <motion.article
      style={{ y, rotateX, scale, opacity, zIndex: i, transformOrigin: "50% 100%" }}
      className={cn(
        "absolute inset-0 overflow-hidden rounded-[28px] bg-[#f3f3f3] will-change-transform",
        EDGE,
        "shadow-[0_-16px_40px_-28px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.9)]",
      )}
    >
      <div className="grid h-full gap-3 p-3 max-md:grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[1fr_1.1fr]">
        {/* copy */}
        <div className="flex flex-col p-2 sm:p-7">
          <span className="font-mono text-[12px] text-zinc-400 max-md:hidden">
            {step.n} / 0{N}
          </span>
          <p className="mt-auto max-w-md text-[clamp(1.25rem,2.8vw,2.3rem)] leading-[1.12] font-medium tracking-[-0.025em] text-zinc-950">
            {step.strong}
            <span className="text-zinc-400"> {step.soft}</span>
          </p>
          <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-zinc-500 max-md:hidden">{step.caption}</p>
          <ul className="mt-4 mb-auto flex flex-wrap gap-1.5 sm:mt-6 sm:gap-2">
            {step.points.map((pt) => (
              <li
                key={pt}
                className={cn("flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] text-zinc-700 sm:px-3 sm:py-1.5 sm:text-[12px]", EDGE)}
              >
                <Check className="size-3.5 text-zinc-400" /> {pt}
              </li>
            ))}
          </ul>
        </div>

        {/* glass illustration */}
        <div
          className={cn("relative overflow-hidden rounded-[20px] bg-[#f3f4f8] max-md:order-first", EDGE)}
          style={step.contain ? { backgroundColor: step.contain } : undefined}
        >
          <Image
            src={step.image}
            alt=""
            fill
            sizes="(min-width: 768px) 560px, 90vw"
            className={step.contain ? "object-contain" : "object-cover"}
            style={{
              objectPosition: step.imagePos ?? "50% 50%",
              transform: step.contain ? `scale(${step.fit ?? 0.72})` : undefined,
            }}
          />
          <div className="absolute right-3 bottom-3 max-sm:scale-90 max-sm:origin-bottom-right sm:right-5 sm:bottom-5">{step.chip}</div>
        </div>
      </div>
    </motion.article>
  );
}

export function StackSteps() {
  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  // s runs 0 → N-1 while the section is pinned, with a short hold at the end
  const s = useTransform(scrollYProgress, [0, 0.9], [0, N - 1], { clamp: true });

  return (
    <section id="steps" className="scroll-mt-24 bg-white">
      <Reveal className="mx-auto max-w-3xl px-6 pt-24 text-center">
        <p className="text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-zinc-300">
          What Hunter does.
        </p>
        <h2 className="text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-zinc-950">
          One honest step at a time
        </h2>
      </Reveal>

      <div ref={track} className="relative -mt-16" style={{ height: `${(N - 1) * 85 + 100}vh` }}>
        <div
          className="sticky top-0 flex h-screen flex-col items-center justify-end overflow-hidden px-4 pt-24 sm:px-6"
          style={{ paddingBottom: BOTTOM }}
        >
          <div className="relative h-full max-h-[720px] w-full max-w-[1040px] [perspective:1600px]">
            {STEPS.map((step, i) => (
              <StepCard key={step.n} step={step} i={i} s={s} />
            ))}
          </div>

          {/* progress */}
          <div className="absolute top-28 right-6 flex items-center gap-1.5 max-md:hidden">
            {STEPS.map((step, i) => (
              <Dot key={step.n} i={i} s={s} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Dot({ i, s }: { i: number; s: MotionValue<number> }) {
  const width = useTransform(s, (v) => (Math.abs(v - i) < 0.5 ? 22 : 6));
  const bg = useTransform(s, (v) => (Math.abs(v - i) < 0.5 ? "#18181b" : "#d4d4d8"));
  return <motion.span style={{ width, backgroundColor: bg }} className="h-1.5 rounded-full" />;
}
