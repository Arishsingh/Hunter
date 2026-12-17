"use client";

import { forwardRef, type ReactNode } from "react";
import { PerspectiveCamera, View } from "@react-three/drei";

type Props = {
  children: ReactNode;
  className?: string;
  /** Add a default camera + lights. Turn off to supply your own. */
  defaults?: boolean;
};

/** Renders 3D content into the shared canvas, positioned over this element. */
export const SceneView = forwardRef<HTMLDivElement, Props>(function SceneView(
  { children, className, defaults = true },
  ref,
) {
  return (
    <View ref={ref as never} className={className}>
      {defaults && (
        <>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={45} />
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 5, 5]} intensity={1.2} />
        </>
      )}
      {children}
    </View>
  );
});
