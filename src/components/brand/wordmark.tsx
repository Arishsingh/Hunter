import { useId } from "react";

/**
 * HUNTER wordmark, drawn as geometric strokes rather than a font,
 * so every stroke can be animated on its own.
 *
 * Units: cap height 100, stroke 14. Each letter is positioned by `x`.
 * The U is split into a cup plus two arm blocks ("eyes") so the intro
 * can pull the arms off and turn the U into a face.
 */

export const STROKE = 14;
export const CAP = 100;

type Letter = {
  id: string;
  x: number;
  w: number;
  paths: string[];
  /** Clip strokes to this box so diagonal ends are cut flat at the cap and baseline. */
  clip?: [number, number];
};

// Letters sit 12 units apart (tight tracking).
export const LETTERS: Letter[] = [
  { id: "H", x: 0, w: 70, paths: ["M7 0V100", "M63 0V100", "M7 50H63"] },
  // U: only the cup is a stroke; the arm tops are the eye rects below
  { id: "U", x: 82, w: 70, paths: ["M7 40V65A28 28 0 0 0 63 65V40"] },
  { id: "N", x: 164, w: 70, paths: ["M7 100V0", "M0.28 -12L69.72 112", "M63 0V100"], clip: [70, 100] },
  { id: "T", x: 246, w: 70, paths: ["M0 7H70", "M35 7V100"] },
  { id: "E", x: 328, w: 63, paths: ["M63 7H7V93H63", "M7 50H54"] },
  { id: "R", x: 403, w: 66, paths: ["M7 100V7H38A21.5 21.5 0 0 1 38 50H7", "M34 50L71.2 112"], clip: [80, 100] },
];

/** U arm blocks ("eyes"), in the U's local coordinates. Height overlaps the cup by 1 to hide seams. */
export const EYES = {
  left: { x: 0, y: 0, width: STROKE, height: 41, rx: 0 },
  right: { x: 70 - STROKE, y: 0, width: STROKE, height: 41, rx: 0 },
};

export const WORD_WIDTH = 469;
export const VIEWBOX = `-24 -24 ${WORD_WIDTH + 48} ${CAP + 48}`;

/** <clipPath> defs for letters that need them. `uid` keeps ids unique per <svg>. */
export function LetterClips({ uid }: { uid: string }) {
  return (
    <defs>
      {LETTERS.filter((l) => l.clip).map((l) => (
        <clipPath key={l.id} id={`${uid}-${l.id}`}>
          <rect width={l.clip![0]} height={l.clip![1]} />
        </clipPath>
      ))}
    </defs>
  );
}

export const clipFor = (uid: string, l: Letter) => (l.clip ? `url(#${uid}-${l.id})` : undefined);

/** Static wordmark for the nav, footer and so on. */
export function Wordmark({ className, title = "HUNTER" }: { className?: string; title?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox={VIEWBOX} className={className} role="img" aria-label={title} fill="none">
      <LetterClips uid={uid} />
      {LETTERS.map((l) => (
        <g key={l.id} transform={`translate(${l.x} 0)`}>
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
      ))}
    </svg>
  );
}
