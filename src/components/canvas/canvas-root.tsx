"use client";

import dynamic from "next/dynamic";

// WebGL never renders on the server.
const Scene = dynamic(() => import("./scene").then((m) => m.Scene), { ssr: false });

export function CanvasRoot() {
  return <Scene />;
}
