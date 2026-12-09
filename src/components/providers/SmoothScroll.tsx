"use client";

import { useEffect } from "react";

const HASH_SCROLL_OFFSET = 8;

/**
 * 1. Publishes the real viewport height as `--noire-vh` so pinned sections and
 *    100svh layouts never fight the mobile URL bar.
 * 2. Upgrades same-page anchor links to eased programmatic scrolling (native
 *    `scroll-behavior: smooth` is kept as the no-JS baseline) while keeping the
 *    URL hash in sync for deep links.
 */
export function SmoothScroll() {
  useEffect(() => {
    const root = document.documentElement;

    const setViewportUnit = () => {
      root.style.setProperty("--noire-vh", `${window.innerHeight * 0.01}px`);
    };

    setViewportUnit();
    window.addEventListener("resize", setViewportUnit, { passive: true });

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    function handleAnchorClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) {
        return;
      }

      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") {
        return;
      }

      const section = document.getElementById(hash.slice(1));
      if (!section) {
        return;
      }

      // Let the browser own the default behaviour when the user asked for less
      // motion; it also handles focus management correctly.
      if (reducedMotionQuery.matches) {
        return;
      }

      event.preventDefault();

      const headerHeight =
        document.documentElement.style.getPropertyValue("--header-height") ||
        "4.5rem";
      const headerPx = Number.parseFloat(headerHeight) * 16 || 72;
      const top =
        section.getBoundingClientRect().top +
        window.scrollY -
        headerPx +
        HASH_SCROLL_OFFSET;

      // Defer one frame: an open overlay (mobile menu, cart drawer) restores
      // `body { overflow }` in its effect cleanup, and scrolling while the lock
      // is still applied would be silently discarded.
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      });

      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    }

    document.addEventListener("click", handleAnchorClick);

    return () => {
      window.removeEventListener("resize", setViewportUnit);
      document.removeEventListener("click", handleAnchorClick);
    };
  }, []);

  return null;
}
