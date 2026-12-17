"use client";

import dynamic from "next/dynamic";

const Sky = dynamic(() => import("./sky").then((m) => m.Sky), { ssr: false });

/**
 * Sky background for a section. Shows a CSS gradient instantly,
 * and the WebGL sky fades in over it once loaded.
 */
export function SkyCanvas({ speed }: { speed?: number }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 bg-[linear-gradient(180deg,#2a6cdc_0%,#6aaef2_45%,#dcecfc_100%)]"
    >
      <div className="absolute inset-0 animate-in fade-in duration-1000">
        <Sky speed={speed} />
      </div>
    </div>
  );
}
