"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { ACESFilmicToneMapping, SRGBColorSpace } from "three";
import { CanvasErrorBoundary } from "@/components/three/CanvasErrorBoundary";
import { JourneyScene } from "@/components/three/scenes/JourneyScene";
import type { JourneyStageId } from "@/data/journeyStages";

export interface JourneyCanvasProps {
  readonly stage: JourneyStageId;
  readonly reducedMotion?: boolean;
  /** Parent-managed viewport gate; the internal observer is a safety net. */
  readonly inView?: boolean;
  readonly onReady?: () => void;
}

const stageKeyMap = {
  harvest: "harvest",
  roast: "roast",
  grind: "grind",
  extract: "extract",
  milk: "milk",
  cup: "cup",
} as const;

/**
 * Buffers concurrent stage updates by one frame so rapid wheel events cannot
 * thrash React re-renders inside the 3D tree.
 */
export function JourneyCanvas({
  stage,
  reducedMotion = false,
  inView: inViewProp,
  onReady,
}: JourneyCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [internalInView, setInternalInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // The pinned canvas is often taller than the viewport; observe the wrapper so
  // the GPU idles once the whole section has scrolled past.
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInternalInView(entry.isIntersecting);
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0">
    <CanvasErrorBoundary
      title="The ritual scene is unavailable"
      description="WebGL could not start in this browser. Scroll on for the text version of the six movements."
      fallback={<div className="h-full w-full bg-espresso-deep" />}
    >
      <Canvas
        shadows
        dpr={reducedMotion ? [1, 1.25] : [1, 1.6]}
        frameloop={
          tabVisible && (inViewProp ?? internalInView) ? "always" : "never"
        }
        camera={{ position: [0, 0.9, 2.72], fov: 34, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
          outputColorSpace: SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
          onReady?.();
        }}
        style={{ touchAction: "pan-y" }}
        aria-hidden="true"
      >
        <Suspense fallback={null}>
          <JourneyScene
            stage={stageKeyMap[stage]}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
    </div>
  );
}
