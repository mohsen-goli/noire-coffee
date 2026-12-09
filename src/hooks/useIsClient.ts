"use client";

import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

/**
 * Hydration-safe client flag. Replaces the `useEffect(() => setMounted(true))`
 * pattern, which triggers a duplicate render and is flagged by React's lint
 * rules for calling setState synchronously inside an effect.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
