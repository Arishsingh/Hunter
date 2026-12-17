"use client";

import { Canvas } from "@react-three/fiber";
import { Preload, View } from "@react-three/drei";
import { Leva } from "leva";
import * as THREE from "three";

/**
 * One fixed, full-screen WebGL canvas for the whole site.
 * Any DOM element can host 3D by rendering <SceneView> (see view.tsx):
 * drei's <View> scissors the shared canvas to that element's box,
 * so you get many 3D sections with a single WebGL context.
 */
export function Scene() {
  const debug = typeof window !== "undefined" && window.location.hash === "#debug";

  return (
    <>
      <Canvas
        // Fixed behind all HTML; pointer events still reach the 3D via eventSource
        style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}
        eventSource={document.body}
        eventPrefix="client"
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        <View.Port />
        <Preload all />
      </Canvas>
      {/* Tweak uniforms live: open the site with #debug in the URL */}
      <Leva hidden={!debug} collapsed />
    </>
  );
}
