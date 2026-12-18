"use client";

import { useEffect, useRef } from "react";

/**
 * Right side of the login page: drifting blue light behind fluted glass, and
 * a glossy orb whose eyes follow the pointer and who smiles (and grins when
 * you point at "Continue with Google").
 */
export function AuthArt() {
  const orb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const o = orb.current;
      if (!o) return;
      const r = o.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 400);
      o.style.setProperty("--lx", `${((dx / d) * k * 7).toFixed(2)}px`);
      o.style.setProperty("--ly", `${((dy / d) * k * 6).toFixed(2)}px`);
    };
    addEventListener("pointermove", onMove);
    return () => removeEventListener("pointermove", onMove);
  }, []);

  return (
    <section
      aria-hidden="true"
      className="auth-art relative isolate min-h-[280px] overflow-hidden rounded-[20px] bg-[#2563eb] max-md:order-first"
    >
      <div className="blob left-[-10%] top-[-10%] h-[60%] w-[70%] bg-[#60a5fa]" />
      <div className="blob right-[-15%] top-[20%] h-[70%] w-[60%] bg-[#1d4ed8] [animation-duration:17s]" />
      <div className="blob left-[-12%] top-[38%] h-[55%] w-[55%] bg-[#a5b4fc] [animation-duration:19s]" />
      <div className="blob bottom-[-18%] left-[10%] h-[45%] w-[80%] bg-[#e0f2fe] [animation-duration:15s]" />
      <div className="flutes absolute inset-0 z-[1]" />

      <div className="orb-wrap absolute top-1/2 left-1/2 z-[3]">
        <div ref={orb} className="orb">
          <span className="eye left-[33%]">
            <i />
          </span>
          <span className="eye right-[33%]">
            <i />
          </span>
          <svg className="mouth" viewBox="0 0 44 24" fill="none">
            <path pathLength={1} d="M5 6 Q22 22 39 6" />
          </svg>
        </div>
        <div className="orb-shadow" />
      </div>
    </section>
  );
}
