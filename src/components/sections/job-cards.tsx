"use client";

import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  BarChart3,
  Boxes,
  Eye,
  Leaf,
  Mountain,
  Palette,
  Plus,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Truck,
  Waves,
} from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

/**
 * "Every job, one card": a row of job cards slides behind a phone sitting on a
 * blue disc. Whichever card passes through the phone shows up larger on its
 * screen. Card style follows the reference: tall white cards, type at the top
 * right, a thin icon, a light title, grey details, tags and a round plus.
 * Every company here is invented.
 */

type Job = {
  icon: typeof Palette;
  tint: string;
  type: string;
  role: string;
  company: string;
  detail: string;
  tags: string;
};

const JOBS: Job[] = [
  { icon: Palette, tint: "text-violet-500", type: "Full-time \\ Remote", role: "Senior Product Designer", company: "Fernway Studio", detail: "€78–92k a year. EU work rights confirmed.", tags: "#figma #checkout #systems" },
  { icon: Truck, tint: "text-sky-500", type: "Full-time", role: "Design Systems Lead", company: "Lumen Freight", detail: "Berlin, two days a week in the office.", tags: "#tokens #react" },
  { icon: Stethoscope, tint: "text-emerald-500", type: "Full-time \\ Hybrid", role: "Product Designer, Growth", company: "Cobalt Health", detail: "London. Applications close Friday.", tags: "#growth #research" },
  { icon: Mountain, tint: "text-amber-500", type: "Contract", role: "Interaction Designer", company: "Quarry & Co", detail: "Remote, six-month contract.", tags: "#prototyping #motion" },
  { icon: Waves, tint: "text-cyan-500", type: "Full-time \\ Remote", role: "UX Researcher", company: "Tidewell", detail: "€64–75k a year. Async team across the EU.", tags: "#interviews #synthesis" },
  { icon: Leaf, tint: "text-lime-600", type: "Full-time", role: "Lead Designer", company: "Orchard Systems", detail: "Amsterdam, with help to relocate.", tags: "#leadership #mentoring" },
  { icon: BarChart3, tint: "text-rose-500", type: "Part-time", role: "Data Visualisation Designer", company: "Northline Labs", detail: "Remote, three days a week.", tags: "#d3 #dashboards" },
  { icon: Boxes, tint: "text-indigo-500", type: "Full-time \\ Remote", role: "Platform Designer", company: "Stackwise", detail: "€70–85k a year. EU only.", tags: "#devtools #cli" },
];

const N = JOBS.length;
const W = 170; // card width outside the phone
const H = 196; // card height
const GAP = 16;
const P = W + GAP; // distance between cards
const LOOP = N * P;
const K = 1.24; // how much larger a card is on the phone screen

const STAGE_H = 640;
const PHONE_TOP = 50;
const PHONE_H = 540;
const BEZEL = 10;
const SLOT_TOP = 104; // where the enlarged card sits inside the screen
const ROW_Y = PHONE_TOP + BEZEL + SLOT_TOP + (H * K) / 2; // row centre, lined up with the phone slot

/** Centre of card i, relative to the stage centre, for a given offset. */
const xOf = (i: number, offset: number) => {
  const v = (((i * P - offset + LOOP / 2) % LOOP) + LOOP) % LOOP;
  return v - LOOP / 2;
};

function JobCard({ job, onPhone }: { job: Job; onPhone?: boolean }) {
  const Icon = job.icon;
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col rounded-[18px] bg-white px-3.5 pt-3 pb-3 text-left",
        onPhone ? "ring-1 ring-zinc-200/70" : "shadow-[0_14px_34px_-16px_rgba(15,35,90,0.35)] ring-1 ring-black/[0.05]",
      )}
    >
      <div className="text-right text-[7px] text-zinc-400">{job.type}</div>
      <Icon className={cn("mt-2.5 size-4 stroke-[1.4]", job.tint)} />
      <div className="mt-2 text-[12.5px] leading-[1.18] font-normal tracking-[-0.01em] text-zinc-800">{job.role}</div>
      <div className="mt-1.5 text-[7.5px] leading-snug text-zinc-500">
        {job.company}
        <br />
        {job.detail}
      </div>
      <div className="mt-auto flex items-center justify-between">
        <span className="text-[6.5px] text-zinc-400">{job.tags}</span>
        <span className="grid size-5 place-items-center rounded-full bg-zinc-100">
          <Plus className="size-3 stroke-[1.5] text-zinc-500" />
        </span>
      </div>
    </div>
  );
}

function RowCard({ i, offset, onPhone }: { i: number; offset: MotionValue<number>; onPhone?: boolean }) {
  const x = useTransform(offset, (o) => xOf(i, o) * (onPhone ? K : 1) - W / 2);
  return (
    <motion.div style={{ x, width: W, height: H, scale: onPhone ? K : 1 }} className="absolute top-0 left-1/2 origin-top">
      <JobCard job={JOBS[i]} onPhone={onPhone} />
    </motion.div>
  );
}

function Phone({ offset }: { offset: MotionValue<number> }) {
  return (
    <div
      className="absolute left-1/2 z-20 w-[262px] -translate-x-1/2 rounded-[48px] bg-zinc-950 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6),inset_0_0_0_1.5px_#3f3f46]"
      style={{ top: PHONE_TOP, height: PHONE_H, padding: BEZEL }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[39px] bg-[#f3f3f4]">
        {/* status bar + island */}
        <div className="flex items-center justify-between bg-white px-6 pt-3 text-[9px] font-semibold text-zinc-900">
          <span>9:41</span>
          <span className="tracking-tighter">●●● ▴ ▮</span>
        </div>
        <div className="absolute top-2 left-1/2 h-[22px] w-[80px] -translate-x-1/2 rounded-full bg-zinc-950" />
        <div className="bg-white px-3 pt-2.5 pb-2">
          <div className="flex items-center justify-center rounded-lg bg-zinc-100 py-1 text-[7.5px] text-zinc-500">hunter.app/jobs</div>
        </div>
        {/* app header */}
        <div className="flex items-center justify-between bg-white px-4 pt-1 pb-3">
          <Wordmark className="h-2 w-auto text-zinc-900" />
          <span className="flex flex-col gap-[3px]">
            <span className="h-px w-3.5 bg-zinc-500" />
            <span className="h-px w-3.5 bg-zinc-500" />
          </span>
        </div>

        {/* the enlarged row, lined up with the row outside */}
        <div className="absolute inset-x-0" style={{ top: SLOT_TOP }}>
          {Array.from({ length: N }, (_, i) => (
            <RowCard key={i} i={i} offset={offset} onPhone />
          ))}
        </div>

        {/* the next card in the list, running off the bottom of the screen */}
        <div
          className="absolute inset-x-[13px] rounded-[18px] bg-white px-4 pt-3.5 ring-1 ring-zinc-200/70"
          style={{ top: SLOT_TOP + H * K + 12, height: 200 }}
        >
          <div className="text-right text-[8.5px] text-zinc-400">Full-time</div>
          <TrendingUp className="mt-3 size-5 stroke-[1.4] text-rose-500" />
          <div className="mt-2.5 text-[15px] leading-[1.18] font-normal tracking-[-0.01em] text-zinc-800">
            Product Analyst, Payments
          </div>
          <div className="mt-1 text-[9.5px] text-zinc-500">Ledgerline Finance</div>
        </div>
      </div>
    </div>
  );
}

export function JobCards() {
  const offset = useMotionValue(0);
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { margin: "-15% 0px" });
  const reduce = useReducedMotion();

  // step one card at a time, pausing with a card centred in the phone
  useEffect(() => {
    if (!inView || reduce) return;
    let controls: ReturnType<typeof animate> | undefined;
    const id = setInterval(() => {
      const target = Math.round(offset.get() / P) * P + P;
      controls = animate(offset, target, { duration: 0.6, ease: [0.65, 0, 0.35, 1] });
    }, 1200);
    return () => {
      clearInterval(id);
      controls?.stop();
    };
  }, [inView, reduce, offset]);

  return (
    <section id="cards" className="scroll-mt-24 overflow-hidden bg-white px-6 py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
        {/* ── left: phone, disc and the sliding cards ── */}
        <Reveal>
          <div ref={stage} className="relative mx-auto w-full max-w-[680px]" style={{ height: STAGE_H }}>
            {/* blue disc with a soft cast shadow */}
            <div className="absolute top-[118px] left-1/2 size-[500px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#3b7bff,#1747d6_55%,#0f37b8)] shadow-[40px_60px_80px_-20px_rgba(0,0,0,0.28)] max-sm:size-[400px]" />

            {/* the row outside the phone (behind it) */}
            <div
              className="absolute inset-x-0 z-10 [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]"
              style={{ top: ROW_Y - H / 2, height: H }}
            >
              {Array.from({ length: N }, (_, i) => (
                <RowCard key={i} i={i} offset={offset} />
              ))}
            </div>

            <Phone offset={offset} />

            {/* notes */}
            <div className="absolute top-[70px] left-[calc(50%+148px)] z-30 text-[13px] leading-tight text-blue-600 max-xl:hidden">
              Everything about
              <br />a job in one card <Eye className="inline size-3.5 align-[-2px]" />
            </div>
            <div className="absolute top-[560px] left-[calc(50%-335px)] z-30 text-[13px] leading-tight text-blue-600 max-xl:hidden">
              Compare and choose
              <br />
              with confidence <Sparkles className="inline size-3.5 align-[-2px]" />
            </div>
          </div>
        </Reveal>

        {/* ── right: the copy ── */}
        <Reveal delay={0.1} className="max-w-md max-lg:mx-auto max-lg:text-center">
          <span className="inline-flex rounded-full bg-zinc-100 px-5 py-1.5 text-[11px] font-medium tracking-[0.18em] text-zinc-500 uppercase">
            One card per job
          </span>
          <h2 className="mt-5 text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-zinc-950">
            Every job, one clear card
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-zinc-500">
            Hunter turns every posting into a single card: the role, the pay, where it is and what it
            asks for. No more jumping between tabs to compare jobs. Line them up and pick the one that
            fits.
          </p>
          <ul className="mt-7 space-y-3 text-[14px] text-zinc-700 max-lg:inline-block max-lg:text-left">
            {["Pay, place and hours at a glance", "Whether you can apply, and why", "Save a job with one tap"].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="grid size-5 place-items-center rounded-full bg-blue-50 text-blue-600">
                  <Plus className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
