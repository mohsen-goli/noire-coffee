import Link from "next/link";
import { HeroVisualFrame } from "@/components/sections/HeroVisualFrame";

export function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-espresso text-ivory"
    >
      {/* Subtle warm studio vignette aligned strictly with our Mocha & Espresso tokens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_74%_42%,rgba(118,81,58,0.20)_0%,rgba(43,27,20,0)_64%)]"
      />

      <div className="relative mx-auto max-w-[1280px] px-6 py-16 md:px-10 md:py-24 lg:px-12 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Editorial Headline, Copy & Actions */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-cream-muted">
              Specialty Coffee &middot; Considered Craft
            </p>

            <h1
              id="hero-heading"
              className="mt-5 max-w-[14ch] font-display text-[clamp(2.75rem,5.2vw,4.5rem)] leading-[1.04] tracking-[-0.01em] text-cream [text-wrap:balance]"
            >
              Crafted in{" "}
              <em className="font-normal italic text-ivory">quiet ritual</em>,
              poured for warmth.
            </h1>

            <p className="mt-6 max-w-[48ch] text-base leading-relaxed tracking-[0.01em] text-cream-muted md:text-lg">
              Explore curated espresso recipes, distinct single-origin profiles,
              and bespoke coffee craft shaped around aroma, balance, and
              texture.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/#menu"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap bg-mocha px-7 py-3 text-sm font-medium tracking-[0.04em] text-ivory transition-colors duration-200 hover:bg-mocha/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Explore Menu
              </Link>

              <Link
                href="/#story"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap border border-hairline-dark px-7 py-3 text-sm font-medium tracking-[0.04em] text-cream transition-colors duration-200 hover:border-cream/50 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Our Story
              </Link>
            </div>
          </div>

          {/* Right Column: Isolated Client Media Frame */}
          <div className="lg:col-span-5">
            <HeroVisualFrame />
          </div>
        </div>
      </div>
    </section>
  );
}
