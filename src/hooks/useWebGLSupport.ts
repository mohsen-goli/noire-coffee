"use client";

import { useSyncExternalStore } from "react";

let cachedSupport: boolean | null = null;

function detectWebGL(): boolean {
  if (cachedSupport !== null) {
    return cachedSupport;
  }

  if (typeof window === "undefined") {
    return false;
  }

  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl");

    cachedSupport = Boolean(context);

    // Release the probe context immediately — browsers cap live contexts.
    if (context && "getExtension" in context) {
      const loseContext = (
        context as WebGLRenderingContext
      ).getExtension("WEBGL_lose_context");
      loseContext?.loseContext();
    }
  } catch {
    cachedSupport = false;
  }

  return cachedSupport;
}

function subscribe(): () => void {
  return () => {};
}

/**
 * One-shot capability probe. WebGL availability does not change at runtime, so
 * there is nothing to subscribe to; the snapshot is cached for the session.
 */
export function useWebGLSupport(): boolean {
  return useSyncExternalStore(
    subscribe,
    detectWebGL,
    () => false,
  );
}
