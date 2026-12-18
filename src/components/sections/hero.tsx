"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useSpring, useTransform, type Variants } from "motion/react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import Image from "next/image";
import { AppPreview } from "@/components/sections/app-preview";
import { useIntro } from "@/stores/intro";

const LINKS = [
  { href: "#what", label: "What we do" },
  { href: "#cards", label: "Job cards" },
  { href: "#steps", label: "How it works" },
  { href: "#faq", label: "FAQ" },
];

const ease = [0.22, 1, 0.36, 1] as const;
const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease } },
};

export function Hero() {
  const card = useRef<HTMLDivElement>(null);
  const introDone = useIntro((s) => s.done);
  const state = introDone ? "show" : "hidden";

  // as you scroll away: the app window lifts and the copy fades
  const { scrollYProgress } = useScroll({ target: card, offset: ["start start", "end start"] });
  // the whole dashboard moves with the scroll: it starts tipped back and a little
  // small, then flattens, grows to full size and slides down as you scroll
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const dashTilt = useTransform(smooth, [0, 0.3], [14, 0]);
  const dashScale = useTransform(smooth, [0, 0.3], [0.93, 1]);
  const dashY = useTransform(smooth, [0, 0.6], [0, 130]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0]);
  const copyY = useTransform(scrollYProgress, [0, 0.45], [0, -40]);
  const skyY = useTransform(scrollYProgress, [0, 1], [0, 90]);

  return (
    <section className="p-2 sm:p-3">
      <div
        ref={card}
        className="relative isolate flex min-h-[calc(100svh-1.5rem)] flex-col overflow-hidden rounded-[28px] pb-24 sm:pb-4 max-sm:[mask-image:linear-gradient(to_bottom,black_calc(100%-7rem),transparent_calc(100%-0.5rem))] sm:[mask-image:linear-gradient(to_bottom,black_calc(100%-20rem),rgba(0,0,0,0.55)_calc(100%-12rem),rgba(0,0,0,0.12)_calc(100%-5rem),transparent_calc(100%-1rem))]"
      >
        {/* sky photo: settles in after the intro, drifts slower than the page on scroll */}
        <motion.div aria-hidden style={{ y: skyY }} className="absolute inset-0 -z-10">
          <motion.div
            initial={{ scale: 1.08 }}
            animate={introDone ? { scale: 1 } : undefined}
            transition={{ duration: 2.4, ease }}
            className="absolute inset-0"
          >
            <Image
              src="/images/hero-sky.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-[50%_80%]"
            />
          </motion.div>
        </motion.div>

        {/* nav */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={introDone ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.8, ease }}
          className="relative z-10 mx-auto flex w-full max-w-6xl items-center gap-8 px-6 pt-6 text-white"
        >
          <Link href="/" aria-label="HUNTER home">
            <Wordmark className="h-4 w-auto" />
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-white/80 md:flex">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="transition-colors hover:text-white">
                {l.label}
              </a>
            ))}
          </nav>
          <a href="/login" className="ml-auto text-sm font-medium underline decoration-white/50 underline-offset-4 hover:decoration-white">
            Sign in
          </a>
        </motion.header>

        {/* copy */}
        <motion.div
          style={{ opacity: copyOpacity, y: copyY }}
          className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 px-6 pt-16 sm:pt-24 lg:grid-cols-[1.45fr_1fr] lg:items-end"
        >
          <motion.div variants={container} initial="hidden" animate={state}>
            <motion.span
              variants={item}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur-md"
            >
              <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px] shadow-emerald-300" />
              Evidence-backed job search
            </motion.span>
            <motion.h1
              variants={item}
              className="mt-5 text-[clamp(2.4rem,5.2vw,4.1rem)] leading-[0.92] font-medium tracking-[-0.032em] text-balance text-white [text-shadow:0_2px_30px_rgba(20,60,140,0.25)]"
            >
              Every application.
              <br />
              One honest agent.
            </motion.h1>
          </motion.div>

          <motion.div variants={container} initial="hidden" animate={state} className="lg:pb-2">
            <motion.p variants={item} className="max-w-md text-[15px] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(20,60,140,0.35)] lg:ml-auto lg:text-right">
              Hunter reads a job, tells you plainly whether you qualify, writes only from facts you’ve
              confirmed, and waits for your approval before anything is sent.
            </motion.p>
            <motion.div variants={item} className="mt-6 flex flex-wrap gap-2.5 lg:justify-end">
              <a
                href="/login"
                className="group inline-flex h-10 items-center gap-1.5 rounded-xl whitespace-nowrap bg-zinc-950 px-4 text-sm font-medium text-white shadow-lg shadow-black/20 transition hover:bg-zinc-800"
              >
                Start hunting
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              <a
                href="#steps"
                className="group inline-flex h-10 items-center gap-1 rounded-xl whitespace-nowrap bg-white px-4 text-sm font-medium text-zinc-900 shadow-lg shadow-black/10 transition hover:bg-white/90"
              >
                See how it works
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </a>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* the app, rising out of the clouds */}
        <motion.div
          className="relative z-10 mx-auto mt-14 w-full max-w-[1240px] flex-1 px-4 sm:px-6 [perspective:1400px]"
        >
          <motion.div
            initial={{ opacity: 0, y: 120, rotateX: 22 }}
            animate={introDone ? { opacity: 1, y: 0, rotateX: 0 } : undefined}
            transition={{ duration: 1.4, delay: 0.45, ease }}
            style={{ transformOrigin: "50% 0%" }}
          >
            <motion.div style={{ rotateX: dashTilt, scale: dashScale, y: dashY, transformOrigin: "50% 0%" }}>
              <AppPreview progress={scrollYProgress} />
            </motion.div>
          </motion.div>
        </motion.div>

      </div>
    </section>
  );
}
