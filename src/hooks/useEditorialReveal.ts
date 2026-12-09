"use client";

import { useEffect } from "react";
import { ensureGsapPlugins, ScrollTrigger } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Declarative scroll choreography engine.
 *
 * Server components emit static markup annotated with `data-reveal`; this hook
 * finds those nodes once after hydration and builds a single GSAP context with
 * batched ScrollTriggers. Batching keeps observer count low and guarantees each
 * element animates exactly once.
 *
 * Supported values:
 *   data-reveal="fade"   fade + small rise
 *   data-reveal="up"     fade + larger rise
 *   data-reveal="mask"   clip-path wipe
 *   data-reveal="scale"  fade + scale settle (for imagery)
 *   data-reveal="line"   horizontal hairline draw
 *   data-reveal-stagger  optional child selector for staggered children
 *
 * Fail-safe: elements carry `opacity: 0` in CSS and are revealed by adding
 * `data-visible="true"`. A watchdog force-reveals anything still hidden after
 * 2.5s, so a JS/GSAP failure can never leave content invisible.
 */
export function useEditorialReveal(
  scopeRef?: React.RefObject<HTMLElement | null>,
) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const scope = scopeRef?.current ?? document.body;
    if (!scope) {
      return;
    }

    const nodes = Array.from(
      scope.querySelectorAll<HTMLElement>("[data-reveal]"),
    );

    if (nodes.length === 0) {
      return;
    }

    const revealAll = () => {
      for (const node of nodes) {
        node.dataset.visible = "true";
        node.style.opacity = "1";
        node.style.transform = "none";
        node.style.clipPath = "none";
      }
    };

    if (reducedMotion) {
      revealAll();
      return;
    }

    let context: { revert: () => void } | null = null;
    let watchdog = 0;

    try {
      const gsap = ensureGsapPlugins();

      context = gsap.context(() => {
        const groups = new Map<string, HTMLElement[]>();

        for (const node of nodes) {
          const key = node.dataset.reveal ?? "fade";
          const list = groups.get(key);
          if (list) {
            list.push(node);
          } else {
            groups.set(key, [node]);
          }
        }

        for (const [kind, elements] of groups) {
          ScrollTrigger.batch(elements, {
            start: "top 90%",
            once: true,
            onEnter: (batch) => {
              for (const element of batch) {
                animateIn(gsap, element as HTMLElement, kind);
              }
            },
            // Elements already above the fold at mount time.
            onRefresh: () => {},
          });
        }
      }, scope);

      const raf = window.requestAnimationFrame(() => ScrollTrigger.refresh());
      watchdog = window.setTimeout(() => {
        // Anything never triggered (e.g. a section removed from view) is shown.
        for (const node of nodes) {
          if (node.dataset.visible !== "true") {
            node.dataset.visible = "true";
            node.style.opacity = "1";
            if (node.style.transform === "") {
              node.style.transform = "none";
            }
          }
        }
        window.cancelAnimationFrame(raf);
      }, 2600);
    } catch {
      revealAll();
    }

    return () => {
      window.clearTimeout(watchdog);
      context?.revert();
    };
  }, [reducedMotion, scopeRef]);
}

function animateIn(
  gsap: ReturnType<typeof ensureGsapPlugins>,
  element: HTMLElement,
  kind: string,
) {
  element.dataset.visible = "true";

  const staggerSelector = element.dataset.revealStagger;
  const targets =
    staggerSelector && staggerSelector.length > 0
      ? element.querySelectorAll(staggerSelector)
      : null;

  if (targets && targets.length > 0) {
    gsap.fromTo(
      targets,
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1.05,
        ease: "power3.out",
        stagger: 0.09,
        overwrite: true,
      },
    );
    return;
  }

  switch (kind) {
    case "mask":
      gsap.fromTo(
        element,
        { clipPath: "inset(0 0 100% 0)", y: 18, opacity: 1 },
        {
          clipPath: "inset(0 0 0% 0)",
          y: 0,
          opacity: 1,
          duration: 1.35,
          ease: "expo.out",
          overwrite: true,
        },
      );
      break;
    case "scale":
      gsap.fromTo(
        element,
        { scale: 1.055, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 1.5,
          ease: "expo.out",
          overwrite: true,
        },
      );
      break;
    case "line":
      gsap.fromTo(
        element,
        { scaleX: 0, transformOrigin: "left center", opacity: 1 },
        {
          scaleX: 1,
          opacity: 1,
          duration: 1.25,
          ease: "power2.inOut",
          overwrite: true,
        },
      );
      break;
    case "up":
      gsap.fromTo(
        element,
        { y: 52, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.15,
          ease: "power3.out",
          overwrite: true,
        },
      );
      break;
    default:
      gsap.fromTo(
        element,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: "power3.out", overwrite: true },
      );
      break;
  }
}
