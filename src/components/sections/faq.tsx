"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { ArrowRight, Plus } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

/** Fine border with a white inner highlight, matching the other sections. */
const EDGE =
  "border border-black/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_0_0_1px_rgba(255,255,255,0.55)]";

const FAQS = [
  {
    q: "What is Hunter?",
    a: "An agent that does the slow parts of a job search for you. It reads postings, checks whether you can apply, writes your resume and answers from facts you've confirmed, and sends nothing until you approve it.",
  },
  {
    q: "Will Hunter ever apply without asking me?",
    a: "No. Every application needs your approval of the exact content and the exact destination. Hunter fingerprints both, so if a single word or the address changes afterwards, the approval lapses and it asks you again.",
  },
  {
    q: "Could Hunter make things up on my resume?",
    a: "Hunter only writes from facts you've confirmed. Select any line to see the fact behind it. If a posting asks for something you haven't confirmed, the question goes to Needs you instead of being guessed.",
  },
  {
    q: "Why don't I get a match score?",
    a: "A single percentage hides the reason. Hunter answers three plain questions on their own: can you apply, does it suit what you want, and what your facts can back. Each answer shows its working.",
  },
  {
    q: "How does Hunter spot scam postings?",
    a: "It checks every posting before you spend time on it, for warning signs such as fees to apply, conditions you can't meet, and roles that have already closed. Anything doubtful is flagged with the reason, so you decide.",
  },
  {
    q: "What's the difference between sent and confirmed?",
    a: "Sent means Hunter has a copy of exactly what went out. Confirmed means the employer acknowledged it, with the receipt saved. Hunter never reports one as the other.",
  },
  {
    q: "Who can see my information?",
    a: "Only you. Your facts, applications and history are kept to your account, and you can export or delete everything at any time.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  // On wide screens the section pins to the screen and scrolling opens each
  // question in turn; the page moves on after the last one. Phones scroll normally.
  const track = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (min-height: 700px)");
    const update = () => setPinned(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const step = useRef(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!pinned) return;
    const i = Math.min(FAQS.length - 1, Math.floor(v * FAQS.length));
    if (i !== step.current) {
      step.current = i;
      setOpen(i);
    }
  });

  return (
    <section id="faq" className="scroll-mt-24 bg-white">
      <div
        ref={track}
        className="relative"
        style={pinned ? { height: `${FAQS.length * 38 + 100}vh` } : undefined}
      >
        <div
          className={cn(
            "px-4 sm:px-6",
            pinned ? "sticky top-0 flex h-screen items-start pt-28" : "py-28",
          )}
        >
          <div className="mx-auto grid w-full max-w-[1040px] gap-12 lg:grid-cols-[0.6fr_1.4fr] lg:gap-16">
            {/* heading */}
            <Reveal className="lg:self-start">
              <span className="inline-flex rounded-full bg-zinc-100 px-4 py-1 text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
                FAQ
              </span>
              <h2 className="mt-4 text-[clamp(1.5rem,2.4vw,1.9rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-zinc-950">
                Questions,
                <span className="block text-zinc-300">answered plainly.</span>
              </h2>
              <p className="mt-3 max-w-[260px] text-[13px] leading-relaxed text-zinc-500">
                Everything people ask before they let an agent near their job search.
              </p>

              <div className={cn("mt-6 max-w-[260px] rounded-[18px] bg-[#f3f3f3] p-4", EDGE)}>
                <p className="text-[13px] font-medium text-zinc-900">Still have a question?</p>
                <p className="mt-1 text-[12px] leading-relaxed text-zinc-500">
                  Start a hunt and ask Hunter directly. It answers from how it actually works.
                </p>
                <a
                  href="#start"
                  className="group mt-3 inline-flex items-center gap-2 rounded-full bg-zinc-950 py-1 pr-1 pl-3.5 text-[12px] font-medium text-white transition hover:bg-zinc-800"
                >
                  Start hunting
                  <span className="grid size-6 place-items-center rounded-full bg-white text-zinc-950">
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </a>
              </div>
            </Reveal>

            {/* questions */}
            <Reveal delay={0.08}>
              <ul className="flex flex-col gap-2.5">
                {FAQS.map((item, i) => {
                  const isOpen = open === i;
                  return (
                    <li
                      key={item.q}
                      className={cn(
                        "overflow-hidden rounded-[20px] transition-colors duration-300",
                        EDGE,
                        isOpen ? "bg-[#f3f3f3]" : "bg-white hover:bg-zinc-50",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? null : i)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-${i}`}
                        className="flex w-full items-center gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                      >
                        <span className="font-mono text-[12px] text-zinc-400">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1 text-[15px] font-medium tracking-[-0.01em] text-zinc-900 sm:text-[16px]">
                          {item.q}
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-full transition-colors",
                            isOpen ? "bg-zinc-950 text-white" : cn("bg-white text-zinc-500", EDGE),
                          )}
                        >
                          <Plus className="size-4" />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={`faq-${i}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <p className="max-w-xl px-5 pb-5 pl-[3.6rem] text-[14px] leading-relaxed text-zinc-500 sm:px-6 sm:pb-6 sm:pl-[3.85rem]">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
