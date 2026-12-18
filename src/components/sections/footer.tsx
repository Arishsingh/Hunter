"use client";

import { motion, useReducedMotion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";

/**
 * Blue footer: link columns and a bottom bar, then a big soft cloud
 * rising from the bottom edge that carries the HUNTER name.
 */

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "What we do", href: "#what" },
      { label: "Job cards", href: "#cards" },
      { label: "How it works", href: "#steps" },
      { label: "Why Hunter", href: "#goals" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Your account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Your facts", href: "#" },
      { label: "Export your data", href: "#" },
      { label: "Delete account", href: "#" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Hunter", href: "#" },
      { label: "Our principles", href: "#goals" },
      { label: "Contact", href: "#" },
      { label: "Help", href: "#" },
    ],
  },
];

const LEGAL = ["Privacy", "Terms", "Cookies", "Accessibility"];

/** The bumpy top edge of the cloud, drawn in a 1440 × 200 box. */
const CLOUD =
  "M0 200 L0 170 A110 110 0 0 1 180 110 A150 150 0 0 1 440 90 A120 120 0 0 1 640 120 A170 170 0 0 1 930 150 A140 140 0 0 1 1150 70 A160 160 0 0 1 1440 120 L1440 200 Z";

export function Footer() {
  const reduce = useReducedMotion();

  return (
    <footer id="start" className="scroll-mt-0 px-2 pb-2 sm:px-3 sm:pb-3">
      <div className="relative isolate overflow-hidden rounded-[32px] bg-[#2563eb] text-white">
        {/* top: brand, link columns, back to top */}
        <div className="mx-auto max-w-[1180px] px-6 pt-16 sm:px-10">
          <div className="grid gap-10 lg:grid-cols-[1fr_auto]">
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-[0.8fr_repeat(3,1fr)]">
              <div className="col-span-2 sm:col-span-3 lg:col-span-1">
                <Wordmark className="h-4 w-auto text-white" />
                <p className="mt-3 max-w-[180px] text-[12px] leading-relaxed text-white/70">
                  Job applications you can stand behind.
                </p>
              </div>
              {COLUMNS.map((c) => (
                <nav key={c.title} aria-label={c.title} className="text-[13px]">
                  <p className="text-[11px] tracking-[0.14em] text-white/60 uppercase">{c.title}</p>
                  <ul className="mt-3 space-y-2">
                    {c.links.map((l) => (
                      <li key={l.label}>
                        <a href={l.href} className="text-white/80 transition hover:text-white">
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="flex h-fit w-fit items-center gap-2 self-start rounded-full border border-white/30 px-4 py-2 text-[12px] text-white/70 transition hover:border-white/40 hover:text-white"
            >
              Back to top <ArrowUp className="size-3.5" />
            </a>
          </div>

          {/* bottom bar */}
          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 py-6 text-[12px] text-white/70">
            <span>© 2026 Hunter</span>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {LEGAL.map((l) => (
                <a key={l} href="#" className="transition hover:text-white">
                  {l}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* cloud carrying the name */}
        <motion.div
          initial={reduce ? false : { y: 80 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-6"
        >
          {/* the edge keeps its shape and crops on narrow screens instead of stretching */}
          <svg
            viewBox="0 0 1440 200"
            preserveAspectRatio="xMidYMax slice"
            className="block h-[110px] w-full sm:h-[200px]"
            aria-hidden
          >
            <path d={CLOUD} fill="#ffffff" />
          </svg>

          <div className="-mt-px bg-white px-6 pb-8 sm:px-10">
            <Wordmark className="mx-auto h-auto w-full max-w-[1180px] text-[#2563eb]" />
          </div>
        </motion.div>
      </div>
    </footer>
  );
}
