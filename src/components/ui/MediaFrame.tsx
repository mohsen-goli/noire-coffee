"use client";

import Image from "next/image";
import { useState } from "react";
import { isImageAvailable } from "@/data/imageAvailability";

export interface MediaFrameProps {
  readonly src: string;
  readonly alt: string;
  readonly sizes: string;
  readonly className?: string;
  readonly imageClassName?: string;
  readonly priority?: boolean;
  /** Fallback monogram shown when the image is unavailable. */
  readonly monogram?: string;
  readonly fallbackLabel?: string;
  readonly quality?: number;
}

/**
 * Photographic frame with an art-directed fallback. Missing assets degrade to a
 * typographic plate rather than a broken image icon — important while the
 * brand's photography set is still being commissioned.
 */
export function MediaFrame({
  src,
  alt,
  sizes,
  className = "",
  imageClassName = "",
  priority = false,
  monogram = "NOIRÉ",
  fallbackLabel,
  quality = 82,
}: MediaFrameProps) {
  const [failed, setFailed] = useState(
    src.length === 0 || !isImageAvailable(src),
  );

  return (
    <div className={`relative overflow-hidden bg-espresso ${className}`}>
      {!failed ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          quality={quality}
          priority={priority}
          className={`object-cover ${imageClassName}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_38%_26%,#4a2f1d_0%,#22140d_58%,#120b07_100%)]"
        >
          {/* Vignette + hairline grid + bean motif: an art-directed plate rather
              than a generic placeholder. */}
          <div className="absolute inset-0 hairline-grid opacity-25" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_70%_80%,rgba(185,130,84,0.18),transparent_70%)]" />
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className="absolute -right-8 -bottom-8 h-48 w-48 text-cream/[0.07]"
          >
            <ellipse cx="60" cy="60" rx="26" ry="38" stroke="currentColor" strokeWidth="2" />
            <path d="M60 24c6 14 6 58 0 72" stroke="currentColor" strokeWidth="2" />
          </svg>

          <div className="relative flex h-full flex-col items-center justify-center gap-3 px-6">
            <span className="font-display text-[1.9rem] leading-none tracking-[0.22em] text-cream/60">
              {monogram}
            </span>
            <span className="h-px w-8 bg-cream/20" />
            {fallbackLabel ? (
              <span className="max-w-[22ch] text-center text-[0.5625rem] leading-[1.9] tracking-[0.18em] uppercase text-cream/35">
                {fallbackLabel}
              </span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
