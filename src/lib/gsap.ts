"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Single registration point for GSAP plugins. Importing `gsap` from anywhere
 * else risks registering ScrollTrigger twice (or not at all).
 */
let registered = false;

export function ensureGsapPlugins(): typeof gsap {
  if (!registered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ ease: "power3.out" });
    registered = true;
  }
  return gsap;
}

export { gsap, ScrollTrigger };
