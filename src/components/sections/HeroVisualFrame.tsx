"use client";

import Image from "next/image";
import { useState } from "react";

export function HeroVisualFrame() {
  const [imageUnavailable, setImageUnavailable] = useState(false);

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[480px] overflow-hidden border border-hairline-dark bg-espresso-deep lg:mx-0 lg:ml-auto">
      {!imageUnavailable ? (
        <>
          <Image
            src="/images/hero-coffee.jpg"
            alt="Artisanal ceramic cup of specialty espresso with rich crema in warm studio lighting"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 480px"
            className="object-cover"
            onError={() => setImageUnavailable(true)}
          />
          {/* Subtle edge vignette so the photo blends naturally into the dark espresso canvas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso-deep/65 via-transparent to-espresso-deep/20"
          />
        </>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_42%,rgba(118,81,58,0.28)_0%,rgba(27,16,12,1)_72%)] px-8 text-center">
          {/* Minimal fine-line cup & saucer visual fallback */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            className="h-28 w-28 text-cream/70"
          >
            <path
              strokeLinecap="round"
              d="M46 28c0-6 5-9 5-15M60 25c0-7 5-10 5-16M74 28c0-6 5-9 5-15"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M30 48h54v20c0 14.912-12.088 27-27 27s-27-12.088-27-27V48Z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M84 54h7.5a9.5 9.5 0 0 1 0 19H84"
            />
            <path strokeLinecap="round" d="M22 101h70" />
          </svg>

          <p className="mt-6 font-display text-2xl tracking-[0.06em] text-cream">
            NOIRÉ
          </p>
          <p className="mt-2 max-w-[26ch] text-xs leading-relaxed tracking-[0.03em] text-cream-muted">
            Place{" "}
            <span className="text-cream">public/images/hero-coffee.jpg</span> to
            display your studio hero photograph.
          </p>
        </div>
      )}
    </div>
  );
}
