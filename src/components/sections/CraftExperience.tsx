"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { HeroFallback } from "@/components/three/HeroCanvas";
import { JOURNEY_STAGES } from "@/data/journeyStages";
import { useIsClient } from "@/hooks/useIsClient";
import { useMediaQuery, DESKTOP_QUERY } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useWebGLSupport } from "@/hooks/useWebGLSupport";
import { ensureGsapPlugins, ScrollTrigger } from "@/lib/gsap";

const JourneyCanvas = dynamic(
  () => import("@/components/three/JourneyCanvas").then((mod) => mod.JourneyCanvas),
  { ssr: false, loading: () => null },
);

/**
 * Flagship Bean-to-Cup section.
 *
 * Desktop (>1024px, fine pointer, WebGL, motion allowed):
 *   The section pins for ~5 viewport heights while a GSAP timeline derives the
 *   active stage from scroll progress. A single R3F canvas cross-fades between
 *   six 3D movements; editorial copy swaps per stage.
 *
 * Mobile / reduced motion / no WebGL:
 *   Natural scroll with the six movements stacked as an editorial scroll-sheet
 *   and lightweight reveal animations. No pinning, no 3D cost.
 */
export function CraftExperience() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const reducedMotion = useReducedMotion();
  const webgl = useWebGLSupport();

  const mounted = useIsClient();
  const [stageIndex, setStageIndex] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneInView, setSceneInView] = useState(true);

  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  // Note: pointer capability is intentionally *not* a gate here. Headless
  // renderers, hybrid tablets with keyboards and some browsers report
  // `(pointer: fine)` as false while still providing precise input; keying the
  // experience off viewport width + WebGL + motion preference is robust.
  const immersive = mounted && isDesktop && !reducedMotion && webgl;

  const handleReady = useCallback(() => setSceneReady(true), []);

  // Pause the WebGL loop when the pinned panel leaves the viewport.
  useEffect(() => {
    const node = pinRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setSceneInView(entry.isIntersecting);
        }
      },
      { rootMargin: "160px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immersive]);

  // GSAP ScrollTrigger derives the active movement from scroll progress.
  // Pinning itself is handled by CSS `position: sticky` inside a tall track —
  // that keeps the choreography jank-free (no layout jumps, no scroll hijack)
  // and degrades to a normal sticky panel if JS is slow to boot.
  useEffect(() => {
    if (!immersive) {
      return;
    }

    const track = trackRef.current;
    if (!track) {
      return;
    }

    const gsap = ensureGsapPlugins();
    let lastIndex = -1;

    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: track,
        start: "top top",
        end: "bottom bottom",
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const nextIndex = Math.min(
            JOURNEY_STAGES.length - 1,
            Math.floor(self.progress * JOURNEY_STAGES.length),
          );
          if (nextIndex !== lastIndex) {
            lastIndex = nextIndex;
            setStageIndex(nextIndex);
          }
        },
      });
    }, track);

    return () => {
      context.revert();
      lastIndex = -1;
      setStageIndex(0);
    };
  }, [immersive]);

  const stage = JOURNEY_STAGES[stageIndex];

  return (
    <section
      id="craft"
      aria-labelledby="craft-heading"
      className="relative bg-espresso-deep text-ivory"
    >
      <div className="sr-only">
        <h2 id="craft-heading">Bean to cup: six movements</h2>
      </div>

      {immersive ? (
        <div
          ref={trackRef}
          className="relative"
          style={{ height: `${JOURNEY_STAGES.length * 100}vh` }}
        >
          <div
            ref={pinRef}
            className="sticky-3d sticky top-0 h-[100svh] w-full overflow-hidden"
          >
            {/* 3D layer — a single canvas whose stage prop follows scroll */}
            <div className="absolute inset-0">
              <div
                className="absolute inset-0 transition-opacity duration-1000"
                style={{ opacity: sceneReady ? 1 : 0 }}
              >
                <JourneyCanvas
                  stage={stage.id}
                  reducedMotion={reducedMotion}
                  inView={sceneInView}
                  onReady={handleReady}
                />
              </div>
              {!sceneReady ? (
                <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_60%_45%,#2c1a11,#100a07_75%)]">
                  <div className="studio-loading h-16 w-16 rounded-full border border-cream/20" />
                </div>
              ) : null}
            </div>

            {/* Vignette + grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_78%_64%_at_18%_52%,rgba(16,10,7,0.9),rgba(16,10,7,0.2)_58%,rgba(16,10,7,0.66))]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hairline-grid opacity-30"
            />

            <DesktopStageOverlay
              stageIndex={stageIndex}
              onSelect={setStageIndex}
            />
          </div>
        </div>
      ) : (
        <StackedStory />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function DesktopStageOverlay({
  stageIndex,
  onSelect,
}: {
  readonly stageIndex: number;
  readonly onSelect: (index: number) => void;
}) {
  const stage = JOURNEY_STAGES[stageIndex];

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-[var(--gutter)] pb-8 pt-[calc(var(--header-height)_+_1.25rem)]">
      {/* Header rail */}
      <div className="pointer-events-auto flex items-center justify-between gap-6 border-b border-hairline-dark pb-4">
        <div className="flex items-center gap-3">
          <span className="numeral text-[0.6875rem] tracking-[0.2em] text-copper">
            {stage.stepNumber}
          </span>
          <span aria-hidden="true" className="h-px w-6 bg-cream/25" />
          <span className="eyebrow text-cream-muted">{stage.eyebrow}</span>
        </div>
        <div className="hidden items-center gap-4 md:flex">
          <span className="eyebrow text-cream-faint">Bean to Cup</span>
          <span className="text-[0.625rem] tracking-[0.14em] text-cream/40 tabular-nums">
            {String(stageIndex + 1).padStart(2, "0")} / 06
          </span>
        </div>
      </div>

      {/* Stage copy + progress rail */}
      <div className="flex items-end justify-between gap-10 pb-2">
        <div className="max-w-[34rem]">
          <StageCopy stageIndex={stageIndex} />

          <p
            className={[
              "mt-5 flex items-center gap-3 text-[0.625rem] tracking-[0.2em] uppercase transition-opacity duration-700",
              stageIndex === 0 ? "text-cream/45 opacity-100" : "opacity-0",
            ].join(" ")}
            aria-hidden={stageIndex !== 0}
          >
            <span className="scroll-cue-line relative block h-6 w-px bg-cream/15" />
            Keep scrolling — the ritual advances
          </p>
        </div>

        {/* Vertical progress index */}
        <nav
          aria-label="Story movements"
          className="pointer-events-auto hidden flex-col items-end gap-3 lg:flex"
        >
          {JOURNEY_STAGES.map((item, index) => {
            const isActive = index === stageIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(index)}
                aria-current={isActive ? "step" : undefined}
                className="group flex items-center gap-3 focus-visible:outline-offset-4"
              >
                <span
                  className={[
                    "text-[0.625rem] tracking-[0.16em] uppercase transition-all duration-500",
                    isActive
                      ? "text-cream"
                      : "text-cream/30 group-hover:text-cream/70",
                  ].join(" ")}
                >
                  {item.id === "harvest"
                    ? "Harvest"
                    : item.id === "roast"
                      ? "Roast"
                      : item.id === "grind"
                        ? "Grind"
                        : item.id === "extract"
                          ? "Extract"
                          : item.id === "milk"
                            ? "Milk"
                            : "Cup"}
                </span>
                <span
                  aria-hidden="true"
                  className={[
                    "block h-px transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isActive
                      ? "w-10 bg-cream"
                      : "w-5 bg-cream/25 group-hover:w-8 group-hover:bg-cream/50",
                  ].join(" ")}
                />
                <span
                  className={[
                    "w-4 text-right text-[0.625rem] tabular-nums transition-colors duration-500",
                    isActive ? "text-copper" : "text-cream/25",
                  ].join(" ")}
                >
                  {index + 1}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

function StageCopy({ stageIndex }: { readonly stageIndex: number }) {
  return (
    <div className="relative min-h-[16.5rem]">
      {JOURNEY_STAGES.map((stage, index) => {
        const isActive = index === stageIndex;
        return (
          <div
            key={stage.id}
            aria-hidden={!isActive}
            className="transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              position: index === 0 ? "relative" : "absolute",
              inset: index === 0 ? undefined : 0,
              opacity: isActive ? 1 : 0,
              transform: isActive
                ? "translateY(0)"
                : "translateY(28px)",
              visibility: isActive ? "visible" : "hidden",
            }}
          >
            <h3 className="max-w-[19ch] font-display text-[clamp(2.1rem,3.3vw,3.1rem)] leading-[1.0] tracking-[-0.02em] text-balance text-ivory">
              {stage.title}{" "}
              <span className="serif-italic text-cream">{stage.emphasis}</span>
            </h3>

            <p className="mt-3.5 text-[0.6875rem] tracking-[0.16em] uppercase text-cream-faint">
              {stage.subtitle}
            </p>

            <p className="mt-4 max-w-[42ch] text-[0.9375rem] leading-[1.72] text-cream-muted">
              {stage.description}
            </p>

            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-hairline-dark pt-4">
              {stage.details.map((detail) => (
                <div key={detail.label}>
                  <dt className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                    {detail.label}
                  </dt>
                  <dd className="mt-1 font-display text-lg text-cream tabular-nums">
                    {detail.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/**
 * Mobile / no-WebGL fallback: a six-panel editorial scroll sheet with CSS
 * reveals. Intentionally not a shrunken pinned layout.
 */
function StackedStory() {
  return (
    <div className="relative">
      <div className="mx-auto max-w-[1440px] px-[var(--gutter)] pt-20 md:pt-28">
        <div className="flex items-center gap-3">
          <span className="numeral text-[0.6875rem] tracking-[0.2em] text-copper">
            02
          </span>
          <span aria-hidden="true" className="h-px w-8 bg-cream/25" />
          <span className="eyebrow text-cream-muted">The Ritual</span>
        </div>

        <h2 className="display-section mt-5 max-w-[16ch] text-ivory">
          Six movements, <span className="serif-italic text-cream">one cup.</span>
        </h2>

        <p className="body-editorial mt-5 max-w-[52ch] text-cream-muted">
          Every cup on our menu can be traced through the same six deliberate
          steps. Follow them in order — or jump to the moment you care about.
        </p>
      </div>

      <div className="mt-14 border-t border-hairline-dark">
        {JOURNEY_STAGES.map((stage) => (
          <article
            key={stage.id}
            id={`craft-${stage.id}`}
            data-reveal="up"
            className="group relative border-b border-hairline-dark"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-y-6 px-[var(--gutter)] py-12 md:grid-cols-12 md:gap-x-8 md:py-16">
              <div className="md:col-span-3">
                <div className="flex items-baseline gap-3">
                  <span className="numeral text-4xl leading-none text-cream/25 transition-colors duration-500 group-hover:text-copper/70">
                    {stage.stepNumber}
                  </span>
                  <span className="eyebrow max-w-[10rem] text-cream-faint">
                    {stage.eyebrow}
                  </span>
                </div>
              </div>

              <div className="md:col-span-6">
                <h3 className="font-display text-[clamp(1.9rem,5vw,2.9rem)] leading-[1.02] tracking-[-0.02em] text-ivory">
                  {stage.title}{" "}
                  <span className="serif-italic text-cream">{stage.emphasis}</span>
                </h3>
                <p className="mt-3 text-[0.6875rem] tracking-[0.16em] uppercase text-cream-faint">
                  {stage.subtitle}
                </p>
                <p className="mt-5 max-w-[44ch] text-[0.9375rem] leading-[1.78] text-cream-muted">
                  {stage.description}
                </p>
              </div>

              <div className="md:col-span-3">
                <dl className="grid grid-cols-3 gap-4 md:grid-cols-1 md:gap-3">
                  {stage.details.map((detail) => (
                    <div
                      key={detail.label}
                      className="border-t border-hairline-dark pt-3"
                    >
                      <dt className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                        {detail.label}
                      </dt>
                      <dd className="mt-1 font-display text-lg text-cream tabular-nums">
                        {detail.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(ellipse_60%_50%_at_80%_50%,rgba(118,81,58,0.14),transparent_70%)] opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          </article>
        ))}
      </div>

      <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-14">
        <div className="flex flex-col items-start justify-between gap-6 border border-hairline-dark p-8 md:flex-row md:items-center">
          <div>
            <p className="font-display text-2xl text-cream">
              Prefer to see it in three dimensions?
            </p>
            <p className="mt-2 text-sm leading-relaxed text-cream-muted">
              The interactive studio below lets you open any recipe — and watch
              it rendered in real time.
            </p>
          </div>
          <a
            href="#studio"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center border border-cream/30 px-6 text-sm tracking-[0.04em] text-cream transition-colors hover:border-cream hover:bg-cream hover:text-espresso"
          >
            Open the studio
          </a>
        </div>
      </div>
    </div>
  );
}

/** Mounted only in the non-immersive branch when WebGL exists — kept for reuse. */
export { HeroFallback };
