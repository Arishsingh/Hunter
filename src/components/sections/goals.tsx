"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Four tilted goal cards, alternating white and Hunter blue, after the
 * reference layout: tags, a big heading with a short paragraph, a lime
 * arrow button, then the cards at slightly different angles and heights.
 */

const EDGE = "border border-black/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]";

const GOALS = [
  {
    n: "01",
    title: "Give you your hours back",
    body: "Hunter reads every posting, checks the conditions and drafts the application, so your time goes on the jobs worth it.",
    tone: "beige",
    rotate: 0,
    y: 24,
  },
  {
    n: "02",
    title: "Keep you in control",
    body: "Nothing is sent without your yes to the exact words and the exact place. Change one word and Hunter asks again.",
    tone: "lime",
    rotate: -4,
    y: -10,
  },
  {
    n: "03",
    title: "Keep every word true",
    body: "Each line of your resume traces back to a fact you confirmed. If something is missing, Hunter asks instead of guessing.",
    tone: "beige",
    rotate: 3,
    y: 40,
  },
  {
    n: "04",
    title: "Keep you safe",
    body: "Postings that ask for fees, can't be met or have already closed are flagged with the reason, before you spend a minute.",
    tone: "lime",
    rotate: -2,
    y: -4,
  },
] as const;

export function Goals() {
  const reduce = useReducedMotion();
  // the staggered heights only apply when the cards sit in one row
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <section id="goals" className="scroll-mt-24 overflow-hidden bg-white px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-[1040px]">
        {/* header */}
        <div className="flex items-start justify-between gap-6">
          <div className="flex flex-wrap gap-2">
            {["Why Hunter", "Your job search"].map((t) => (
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
            A job search that takes less of your time and none of your honesty. Hunter does the reading and the
            writing; you keep every decision that matters, and every word stays true.
          </p>
        </motion.div>

        {/* cards */}
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {GOALS.map((g, i) => {
            const lime = g.tone === "lime";
            const y = wide ? g.y : 0;
            const rotate = wide ? g.rotate : g.rotate / 2;
            return (
              <motion.article
                key={g.n}
                initial={reduce ? false : { opacity: 0, y: 60, rotate: 0 }}
                whileInView={{ opacity: 1, y, rotate }}
                whileHover={{ rotate: 0, y: y - 8, transition: { duration: 0.3 } }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.8, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "group flex min-h-[300px] flex-col rounded-[24px] p-5",
                  EDGE,
                  lime ? "border-blue-700/40 bg-[#2563eb] shadow-[0_20px_40px_-20px_rgba(37,99,235,0.55),inset_0_1px_0_rgba(255,255,255,0.25)]" : "bg-white shadow-[0_20px_40px_-24px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.9)]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "grid size-10 place-items-center rounded-full font-mono text-[12px]",
                      lime ? "bg-white/15 text-white" : "bg-blue-50 text-blue-700",
                    )}
                  >
                    {g.n}
                  </span>
                  <ArrowUpRight className={cn("size-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5", lime ? "text-white" : "text-blue-600")} />
                </div>
                <h3 className={cn("mt-auto pt-10 text-[19px] leading-snug font-semibold tracking-[-0.015em]", lime ? "text-white" : "text-zinc-950")}>
                  {g.title}
                </h3>
                <p className={cn("mt-3 text-[13px] leading-relaxed", lime ? "text-white/80" : "text-zinc-500")}>{g.body}</p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
