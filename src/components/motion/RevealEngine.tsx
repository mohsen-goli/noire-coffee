"use client";

import { useRef } from "react";
import { useEditorialReveal } from "@/hooks/useEditorialReveal";

/**
 * Mounts once per page. Wraps the server-rendered tree and applies the
 * declarative scroll reveal choreography to any `[data-reveal]` descendant.
 */
export function RevealEngine({ children }: { readonly children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEditorialReveal(ref);

  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  );
}
