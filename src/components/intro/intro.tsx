"use client";

import { useId, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import {
  LETTERS,
  EYES,
  STROKE,
  VIEWBOX,
  WORD_WIDTH,
  LetterClips,
  clipFor,
} from "@/components/brand/wordmark";
import { useIntro } from "@/stores/intro";

gsap.registerPlugin(useGSAP);

const WORD_CENTER = WORD_WIDTH / 2;

/** Three square dots after the word: "HUNTER..." (intro only, not the logo). */
const DOT = STROKE; // same weight as the letters
const DOT_COLOR = "#2563eb"; // blue
const DOT_GAP = 10;
const DOTS_X = WORD_WIDTH + 14;
const DOTS = [0, 1, 2].map((i) => DOTS_X + i * (DOT + DOT_GAP));
const DOTS_END = DOTS[2] + DOT;

/** Seconds between one letter starting and the next (letters overlap). */
const STEP = 0.28;
/** Seconds each stroke takes to travel its route into place. */
const TRAVEL = 0.6;

/**
 * Each letter is drawn by one or more "snakes": a line exactly as long as the
 * stroke it becomes, travelling along `route` and coming to rest on `glyph`.
 * `route` always ends with the glyph, so the line slides off the curve and
 * settles into the letter. Letter-local units: cap height 100, y points down.
 */
type Snake = { route: string; glyph: string };

const SNAKES: Record<string, Snake[]> = {
  H: [
    // left stem rises up from below
    { route: "M7 200V0", glyph: "M7 100V0" },
    // right stem drops in from above
    { route: "M63 -110V100", glyph: "M63 0V100" },
    // crossbar slides in from the right
    { route: "M150 50H7", glyph: "M63 50H7" },
  ],
  U: [
    // loops up and over in a big arch, then pours down into the U
    {
      route: "M-30 60C-30 -110 63 -110 63 0V65A28 28 0 0 1 7 65V0",
      glyph: "M63 0V65A28 28 0 0 1 7 65V0",
    },
  ],
  N: [
    // shoots up from below and zig-zags into the N
    { route: "M7 210V0L63 100V0", glyph: "M7 100V0L63 100V0" },
  ],
  T: [
    // stem rises, then the bar sweeps in from the left
    { route: "M35 200V7", glyph: "M35 100V7" },
    { route: "M-90 7H70", glyph: "M0 7H70" },
  ],
  E: [
    // a long line slides along the baseline and curls up into the E
    { route: "M190 93H7V7H63", glyph: "M63 93H7V7H63" },
    { route: "M140 50H7", glyph: "M54 50H7" },
  ],
  R: [
    // drops from above and wraps round the bowl
    { route: "M7 -120V100", glyph: "M7 0V100" },
    { route: "M7 7H38A21.5 21.5 0 0 1 38 50H7", glyph: "M7 7H38A21.5 21.5 0 0 1 38 50H7" },
    // the leg kicks in from the top right
    { route: "M120 -30L34 50L64 100", glyph: "M34 50L64 100" },
  ],
};

/** Measure an SVG path's length without rendering it. */
function lengthOf(svg: SVGSVGElement, d: string) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  svg.appendChild(p);
  const len = p.getTotalLength();
  p.remove();
  return len;
}

/**
 * Opening animation:
 *  1. HUNTER writes itself left to right. Each stroke is a line that travels in
 *     along a curve and settles into its letter; letters overlap, and the word
 *     re-centres and zooms in slightly as it grows.
 *  2. Each finished letter swaps to the exact logo shape with a small squash.
 *  3. A short hold, then the curtain lifts to reveal the site.
 */
export function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [gone, setGone] = useState(false);
  const finish = useIntro((s) => s.finish);
  const uid = useId().replace(/:/g, "");

  useGSAP(
    () => {
      // Reduced motion: no intro at all
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(root.current, { display: "none" });
        finish();
        return;
      }

      const q = gsap.utils.selector(root);
      const svg = root.current!.querySelector("svg")!;
      const word = q("[data-word]");

      const t = gsap.timeline({ onComplete: () => setGone(true) });
      tl.current = t;
      // Dev only: scrub the intro from the console, e.g. __intro.pause().seek(1)
      if (process.env.NODE_ENV === "development") t.call(() => void Object.assign(window, { __intro: t }), [], 0);

      // Park every snake just before the start of its route (invisible)
      q<SVGPathElement>("[data-snake] path").forEach((p) => {
        const total = p.getTotalLength();
        const glyph = lengthOf(svg, p.dataset.glyph!);
        p.style.strokeDasharray = `${glyph} ${total + glyph}`;
        p.style.strokeDashoffset = `${glyph + STROKE}`; // a little past the start, so no dot shows
        p.dataset.end = String(-(total - glyph));
      });
      t.set(q("[data-final]"), { autoAlpha: 0 })
        .set(svg, { autoAlpha: 1 })
        // gentle zoom-in across the whole build
        .fromTo(svg, { scale: 0.94 }, { scale: 1, duration: 0.3 + LETTERS.length * STEP + TRAVEL, ease: "power1.out" }, 0);

      LETTERS.forEach((l, i) => {
        const at = 0.3 + i * STEP;
        const snakes = q<SVGPathElement>(`[data-letter='${l.id}'] [data-snake] path`);
        const final = q(`[data-letter='${l.id}'] [data-final]`);

        // keep the letters written so far centred
        t.to(word, { x: WORD_CENTER - (l.x + l.w) / 2, duration: 0.6, ease: "power3.out" }, at);

        // each stroke travels its route and comes to rest on the glyph
        snakes.forEach((p, j) => {
          t.to(p, { strokeDashoffset: Number(p.dataset.end), duration: TRAVEL, ease: "power3.inOut" }, at + j * 0.07);
        });

        // swap to the exact logo letter, with a small landing squash
        const landed = at + (snakes.length - 1) * 0.07 + TRAVEL;
        t.set(q(`[data-letter='${l.id}'] [data-snake]`), { autoAlpha: 0 }, landed)
          .set(final, { autoAlpha: 1 }, landed)
          .fromTo(
            final,
            { scaleY: 0.88, scaleX: 1.06, transformOrigin: "50% 100%" },
            { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.45)" },
            landed,
          );
      });

      // the dots drop in one by one, recentring the word, then do a little wave
      const dots = q("[data-dot]");
      const dotsAt = 0.3 + LETTERS.length * STEP + 0.15;
      t.to(word, { x: WORD_CENTER - DOTS_END / 2, duration: 0.6, ease: "power3.out" }, dotsAt)
        .fromTo(
          dots,
          { y: -60, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.12, ease: "bounce.out" },
          dotsAt,
        )
        .to(dots, { y: -14, duration: 0.18, stagger: 0.1, ease: "power2.out", yoyo: true, repeat: 1 }, ">+0.1");

      // reveal the site
      t.addLabel("exit", "+=0.4")
        .to(svg, { scale: 0.94, autoAlpha: 0, duration: 0.6, ease: "power2.in" }, "exit")
        .to(root.current, { yPercent: -100, duration: 1, ease: "expo.inOut", onStart: finish }, "exit+=0.25");
    },
    { scope: root },
  );

  const skip = () => {
    const t = tl.current;
    if (t && t.time() < t.labels.exit) t.seek("exit");
  };

  if (gone) return null;

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-white text-black"
      aria-label="HUNTER"
      role="img"
    >
      <svg
        viewBox={VIEWBOX}
        className="invisible w-[min(28vw,158px)] overflow-visible"
        fill="none"
        aria-hidden
      >
        <LetterClips uid={uid} />
        <g data-word>
          {LETTERS.map((l) => (
            <g
              key={l.id}
              data-letter={l.id}
              transform={`translate(${l.x} 0)`}
            >
              {/* the travelling strokes */}
              <g data-snake>
                {SNAKES[l.id].map((s) => (
                  <path
                    key={s.route}
                    d={s.route}
                    data-glyph={s.glyph}
                    stroke="currentColor"
                    strokeWidth={STROKE}
                    strokeLinejoin="round"
                    strokeDasharray="0 1"
                  />
                ))}
              </g>
              {/* the exact logo letter, shown once the strokes land */}
              <g data-final>
                <g clipPath={clipFor(uid, l)}>
                  {l.paths.map((d) => (
                    <path key={d} d={d} stroke="currentColor" strokeWidth={STROKE} />
                  ))}
                </g>
                {l.id === "U" && (
                  <>
                    <rect {...EYES.left} fill="currentColor" />
                    <rect {...EYES.right} fill="currentColor" />
                  </>
                )}
              </g>
            </g>
          ))}
          {DOTS.map((x) => (
            <rect key={x} data-dot x={x} y={100 - DOT} width={DOT} height={DOT} fill={DOT_COLOR} opacity={0} />
          ))}
        </g>
      </svg>

      <button
        type="button"
        onClick={skip}
        className="absolute right-6 bottom-6 font-mono text-xs tracking-widest text-black/40 uppercase transition-colors hover:text-black"
      >
        Skip
      </button>
    </div>
  );
}
