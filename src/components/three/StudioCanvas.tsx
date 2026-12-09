"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { ACESFilmicToneMapping, SRGBColorSpace } from "three";
import { CanvasErrorBoundary } from "@/components/three/CanvasErrorBoundary";
import { StudioScene } from "@/components/three/StudioScene";
import type { DrinkModifications } from "@/types/customizer";
import type { CoffeeProduct } from "@/types/menu";

export interface StudioCanvasProps {
  readonly product: CoffeeProduct;
  readonly recipe: DrinkModifications;
  readonly reducedMotion?: boolean;
  readonly onReady?: () => void;
}

export function StudioCanvas({
  product,
  recipe,
  reducedMotion = false,
  onReady,
}: StudioCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const handler = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="absolute inset-0" ref={containerRef}>
      <CanvasErrorBoundary
        title="Studio preview unavailable"
        description="This browser could not start WebGL. Every recipe, ingredient and price is still listed beside the stage."
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-espresso-deep px-6 text-center text-xs tracking-[0.16em] uppercase text-cream/40">
            Preview unavailable — recipe shown at left
          </div>
        }
      >
        {inView ? (
          <Canvas
            shadows
            dpr={reducedMotion ? [1, 1.25] : [1, 1.65]}
            frameloop={tabVisible && inView ? "always" : "never"}
            camera={{ position: [0, 1.02, 2.5], fov: 32, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
              outputColorSpace: SRGBColorSpace,
            }}
            onCreated={({ gl }) => {
              gl.setClearAlpha(0);
              onReady?.();
            }}
            style={{ touchAction: "pan-y" }}
          >
            <Suspense fallback={null}>
              <StudioScene
                product={product}
                recipe={recipe}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </Canvas>
        ) : null}
      </CanvasErrorBoundary>
    </div>
  );
}
