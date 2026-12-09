"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { HeroFallback } from "@/components/three/HeroCanvas";

const HeroCanvas = dynamic(
  () => import("@/components/three/HeroCanvas").then((mod) => mod.HeroCanvas),
  {
    ssr: false,
    loading: () => <StageSkeleton />,
  },
);

function StageSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_58%_40%,#33200f_0%,#180e09_60%,#100a07_100%)]"
    >
      <div className="studio-loading h-24 w-24 rounded-full border border-cream/25" />
      <p className="mt-6 text-[0.625rem] tracking-[0.34em] uppercase text-cream/45">
        Warming the studio
      </p>
    </div>
  );
}

/**
 * Defers the WebGL bundle until the hero is near the viewport (it is the first
 * section, so `immediate` is appropriate) and keeps a skeleton until the first
 * frame is committed — preventing a flash of empty canvas.
 */
export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = ref.current;

    if (!node || typeof IntersectionObserver === "undefined") {
      const raf = window.requestAnimationFrame(() => setShouldLoad(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative h-full w-full">
      <div
        className="absolute inset-0 transition-opacity duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ opacity: ready ? 1 : 0 }}
      >
        {shouldLoad ? <HeroCanvas onReady={() => setReady(true)} /> : null}
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: ready ? 0 : 1,
          pointerEvents: "none",
        }}
      >
        {shouldLoad ? <StageSkeleton /> : <HeroFallback />}
      </div>

      {!shouldLoad ? (
        <noscript>
          <HeroFallback />
        </noscript>
      ) : null}
    </div>
  );
}
