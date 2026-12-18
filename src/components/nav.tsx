"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Wordmark } from "@/components/brand/wordmark";

/** Floating pill nav that appears once you scroll past the hero. */
export function Nav() {
  const { scrollY } = useScroll();
  const [shown, setShown] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShown(y > window.innerHeight * 0.75));

  return (
    <AnimatePresence>
      {shown && (
        <motion.header
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.98 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 top-4 z-50 flex justify-center px-4"
        >
          <div className="flex items-center gap-6 rounded-2xl border border-zinc-200/70 bg-white/75 py-2 pr-2 pl-4 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl">
            <Link href="/" aria-label="HUNTER home">
              <Wordmark className="h-3 w-auto text-zinc-900" />
            </Link>
            <nav className="hidden items-center gap-5 text-[13px] text-zinc-500 sm:flex">
              <a href="#what" className="hover:text-zinc-900">What we do</a>
              <a href="#cards" className="hover:text-zinc-900">Job cards</a>
              <a href="#steps" className="hover:text-zinc-900">How it works</a>
              <a href="#faq" className="hover:text-zinc-900">FAQ</a>
            </nav>
            <a href="/login" className="rounded-xl bg-zinc-950 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-zinc-800">
              Start hunting
            </a>
          </div>
        </motion.header>
      )}
    </AnimatePresence>
  );
}
