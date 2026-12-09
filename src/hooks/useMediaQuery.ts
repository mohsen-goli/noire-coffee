"use client";

import { useSyncExternalStore } from "react";

function subscribe(query: string) {
  return (onStoreChange: () => void) => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return () => {};
    }

    const list = window.matchMedia(query);
    list.addEventListener("change", onStoreChange);
    return () => list.removeEventListener("change", onStoreChange);
  };
}

/**
 * Hydration-safe media query hook. Returns `false` on the server so markup is
 * stable, then resolves on the client.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribe(query),
    () => {
      if (
        typeof window === "undefined" ||
        typeof window.matchMedia !== "function"
      ) {
        return false;
      }
      return window.matchMedia(query).matches;
    },
    () => false,
  );
}

export const DESKTOP_QUERY = "(min-width: 1024px)";
export const MOUSE_QUERY = "(hover: hover) and (pointer: fine)";
