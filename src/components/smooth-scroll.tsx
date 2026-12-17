"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIntro } from "@/stores/intro";

gsap.registerPlugin(ScrollTrigger);

let instance: Lenis | null = null;
/** The live Lenis instance, e.g. to stop scrolling during the intro. */
export const getLenis = () => instance;

/** Lenis smooth scroll driven by the GSAP ticker, so ScrollTrigger stays in sync. */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const introDone = useIntro((s) => s.done);

  // No scrolling while the intro plays
  useEffect(() => {
    document.documentElement.style.overflow = introDone ? "" : "hidden";
    if (introDone) instance?.start();
    else instance?.stop();
  }, [introDone]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
    instance = lenis;
    if (!useIntro.getState().done) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      instance = null;
    };
  }, []);

  return <>{children}</>;
}
