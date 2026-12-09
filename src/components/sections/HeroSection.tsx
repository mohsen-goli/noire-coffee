import Link from "next/link";
import { HeroStage } from "@/components/three/HeroStage";
import { MENU_RECIPE_COUNT } from "@/data/catalog";

const HERO_STATS = [
  { value: "06", label: "Movements, bean to cup" },
  { value: "1,850–2,150 m", label: "Growing altitude" },
  { value: "04", label: "Single-origin lots" },
] as const;

export function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden bg-espresso-deep text-ivory"
    >
      {/* Chiaroscuro backdrop layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_72%_38%,rgba(118,81,58,0.34)_0%,rgba(43,27,20,0.1)_45%,rgba(16,10,7,0)_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hairline-grid opacity-[0.55]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-24 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(185,130,84,0.16),transparent_65%)] blur-2xl"
      />

      <div className="relative mx-auto flex min-h-[calc(100svh_-_var(--header-height))] w-full max-w-[1440px] flex-col px-[var(--gutter)] pb-8 pt-7 md:pt-10 lg:pb-10">
        {/* Top meta rail */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline-dark pb-5">
          <p className="eyebrow text-cream-faint">
            Est. 2014 · Frankfurt · Specialty Roastery
          </p>
          <div className="hidden items-center gap-6 sm:flex">
            <span className="eyebrow text-cream-faint">No. 07 / Winter Edition</span>
            <span className="h-1 w-1 rounded-full bg-copper/70" aria-hidden="true" />
            <span className="eyebrow text-cream-faint">
              {MENU_RECIPE_COUNT} stated recipes
            </span>
          </div>
        </div>

        {/* Main composition */}
        <div className="grid flex-1 grid-cols-1 items-center gap-y-9 pt-7 lg:grid-cols-12 lg:gap-x-8 lg:pt-0">
          {/* Editorial column */}
          <div className="relative z-10 order-2 lg:order-1 lg:col-span-6 lg:pb-10 xl:col-span-6">
            <div className="flex items-center gap-4">
              <span className="h-px w-10 bg-cream/40" aria-hidden="true" />
              <p className="eyebrow-lg text-cream-muted">
                Chiaroscuro&nbsp;Editorial
              </p>
            </div>

            <h1
              id="hero-heading"
              className="display-hero mt-6 max-w-[13ch] text-ivory"
            >
              <span className="block overflow-hidden">
                <span className="block">Coffee,</span>
              </span>
              <span className="block overflow-hidden">
                <span className="serif-italic block text-cream">told in</span>
              </span>
              <span className="block overflow-hidden">
                <span className="block">shadow &amp; light.</span>
              </span>
            </h1>

            <p className="body-editorial mt-7 max-w-[46ch] text-cream-muted">
              NOIRÉ is a specialty coffee house built around six deliberate
              movements — from a hand-picked cherry at 2,050 metres to a
              stoneware cup at 58 degrees. Nothing hurried. Nothing hidden.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Link
                href="#menu"
                className="cta-fill group inline-flex min-h-[52px] items-center justify-center gap-3 bg-cream px-8 text-sm font-medium tracking-[0.06em] text-espresso transition-colors duration-300 hover:text-espresso focus-visible:outline-offset-4"
              >
                <span className="relative z-10">Explore the menu</span>
                <span
                  aria-hidden="true"
                  className="relative z-10 translate-x-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1.5"
                >
                  →
                </span>
              </Link>

              <Link
                href="#craft"
                className="inline-flex min-h-[52px] items-center justify-center gap-3 border border-cream/25 px-8 text-sm font-medium tracking-[0.06em] text-cream transition-colors duration-300 hover:border-cream/60 hover:bg-cream/5 hover:text-ivory focus-visible:outline-offset-4"
              >
                Bean to cup
                <span aria-hidden="true" className="text-cream-faint">
                  06
                </span>
              </Link>
            </div>

            <dl className="mt-9 grid max-w-[34rem] grid-cols-3 gap-4 border-t border-hairline-dark pt-5 lg:mt-10">
              {HERO_STATS.map((stat) => (
                <div key={stat.label}>
                  <dt className="sr-only">{stat.label}</dt>
                  <dd>
                    <span className="numeral block text-xl text-cream md:text-2xl">
                      {stat.value}
                    </span>
                    <span className="mt-1.5 block text-[0.6875rem] leading-snug tracking-[0.02em] text-cream-faint">
                      {stat.label}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 3D stage */}
          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[330px] sm:max-w-[400px] lg:aspect-auto lg:h-[min(64vh,600px)] xl:h-[min(70vh,650px)] lg:max-w-none">
              {/* Framing hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 border border-cream/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-3 top-8 z-20 hidden flex-col items-center gap-2 lg:flex"
              >
                <span className="h-16 w-px bg-gradient-to-b from-transparent via-cream/35 to-transparent" />
                <span className="text-[0.5625rem] tracking-[0.4em] uppercase text-cream/35 [writing-mode:vertical-rl]">
                  WebGL · Live
                </span>
                <span className="h-16 w-px bg-gradient-to-b from-transparent via-cream/35 to-transparent" />
              </div>

              <HeroStage />

              {/* Stage caption */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 bg-gradient-to-t from-espresso-deep via-espresso-deep/70 to-transparent px-5 pb-5 pt-16">
                <div>
                  <p className="eyebrow text-cream-faint">Plate 01</p>
                  <p className="mt-1.5 font-display text-lg leading-tight text-cream">
                    Stoneware No. 04 <span className="serif-italic text-cream-muted">— crema &amp; steam</span>
                  </p>
                </div>
                <p className="hidden text-right text-[0.625rem] leading-relaxed tracking-[0.08em] uppercase text-cream/45 sm:block">
                  Move to
                  <br />
                  look closer
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom scroll cue */}
        <div className="relative z-10 mt-6 flex items-center justify-between gap-6 border-t border-hairline-dark pt-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="scroll-cue-line relative block h-8 w-px bg-cream/10"
            />
            <span className="eyebrow text-cream-faint">Scroll — the ritual begins</span>
          </div>
          <p className="hidden max-w-[36ch] text-right text-[0.6875rem] leading-relaxed tracking-[0.02em] text-cream/35 md:block">
            Roasted in Frankfurt. Served in small rooms with loud conversation
            and quiet espresso.
          </p>
        </div>
      </div>
    </section>
  );
}
