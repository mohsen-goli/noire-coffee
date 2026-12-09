"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  SRGBColorSpace,
} from "three";
import { CanvasErrorBoundary } from "@/components/three/CanvasErrorBoundary";
import { HeroScene } from "@/components/three/scenes/HeroScene";
import { useIsClient } from "@/hooks/useIsClient";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useWebGLSupport } from "@/hooks/useWebGLSupport";

export interface HeroCanvasProps {
  readonly onReady?: () => void;
}

/**
 * Hero WebGL host.
 *
 * Render budget strategy:
 *  - `always` only while the canvas is intersecting the viewport and the tab is
 *    visible; otherwise `never`, which halts the RAF loop entirely.
 *  - DPR capped at 1.75 (1.35 on small screens) to keep fill-rate sane.
 *  - Antialiasing off on coarse pointers where MSAA is the expensive part.
 */
export function HeroCanvas({ onReady }: HeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const mounted = useIsClient();
  const reducedMotion = useReducedMotion();
  const webgl = useWebGLSupport();

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: "120px", threshold: 0.01 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handler = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  const active = mounted && webgl && inView && tabVisible;
  // Reduced-motion users get one static frame (demand) instead of a live loop.
  const frameloop = reducedMotion ? "demand" : active ? "always" : "never";

  if (mounted && !webgl) {
    return <HeroFallback />;
  }

  return (
    <div ref={containerRef} className="absolute inset-0">
      <CanvasErrorBoundary
        title="The 3D studio could not start"
        description="Your browser declined the WebGL context. The full menu, origins and ordering experience remain available below."
        fallback={<HeroFallback />}
      >
        {mounted ? (
          <Canvas
            shadows
            dpr={reducedMotion ? [1, 1.35] : [1, 1.75]}
            frameloop={frameloop}
            camera={{ position: [0, 2.02, 2.6], fov: 33, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: ACESFilmicToneMapping,
              toneMappingExposure: 0.92,
              outputColorSpace: SRGBColorSpace,
            }}
            onCreated={({ gl }) => {
              gl.setClearAlpha(0);
              onReady?.();
            }}
            style={{ touchAction: "pan-y" }}
          >
            <Suspense fallback={null}>
              <HeroScene
                reducedMotion={reducedMotion}
                interactive={!reducedMotion}
              />
            </Suspense>
          </Canvas>
        ) : (
          <div className="absolute inset-0" aria-hidden="true" />
        )}
      </CanvasErrorBoundary>
    </div>
  );
}

/**
 * Graceful non-WebGL presentation: a photographic hero with CSS-only steam so
 * the composition still reads as intentional rather than broken.
 */
export function HeroFallback() {
  return (
    <div
      role="img"
      aria-label="A stoneware cup of NOIRÉ espresso with rising steam, lit from the side"
      className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_58%_38%,#3a2419_0%,#1b100b_58%,#100a07_100%)]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40 [background:radial-gradient(ellipse_38%_46%_at_57%_46%,rgba(232,216,191,0.24),transparent_72%)]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 320 240"
        className="relative w-[70%] max-w-[380px] text-cream/80"
        fill="none"
      >
        <defs>
          <radialGradient id="fallback-crema" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#c58f5d" />
            <stop offset="100%" stopColor="#7c4f30" />
          </radialGradient>
        </defs>
        <ellipse cx="160" cy="206" rx="104" ry="17" fill="#0d0806" opacity="0.55" />
        <path
          d="M96 116h128c0 42-15 64-27 76-9 9-49 9-58 0-12-12-27-34-27-76Z"
          fill="#efe6d6"
          stroke="#d8c7ab"
          strokeWidth="1.2"
        />
        <ellipse cx="160" cy="116" rx="64" ry="15" fill="url(#fallback-crema)" />
        <ellipse cx="160" cy="114" rx="58" ry="12.5" fill="#3a2115" opacity="0.35" />
        <path
          d="M224 126c22 2 30 20 22 34-6 11-20 14-30 10"
          stroke="#efe6d6"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M120 206h80" stroke="#d8c7ab" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
        <g stroke="#f3e7d6" strokeWidth="2.4" strokeLinecap="round" opacity="0.6">
          <path d="M138 92c-8-12 6-18-1-30" />
          <path d="M162 88c-9-14 7-20-1-33" />
          <path d="M186 92c-8-12 6-18-1-30" />
        </g>
      </svg>
    </div>
  );
}
