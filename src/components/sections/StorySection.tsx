import Link from "next/link";
import { MediaFrame } from "@/components/ui/MediaFrame";

const PRINCIPLES = [
  {
    index: "01",
    title: "Buy small, buy again",
    body: "Six farms, most of them for four years or more. We pay above the export floor and publish what we paid on request — because a relationship you cannot audit is a marketing claim.",
  },
  {
    index: "02",
    title: "Roast for structure",
    body: "Every profile is developed until the bean has bones: sweetness that holds under milk, acidity that survives a filter, and a finish that does not turn to ash as the cup cools.",
  },
  {
    index: "03",
    title: "Serve with restraint",
    body: "Fifteen recipes. No syrups on the shelf. One espresso machine running at 9 bar and a grinder calibrated twice a day. The shortest path between a good bean and a good cup is usually the least interesting one to describe.",
  },
] as const;

const TIMELINE = [
  { year: "2014", event: "A two-kilo sample roaster in a Frankfurt basement." },
  { year: "2017", event: "First direct contract: Chelbesa, Yirgacheffe." },
  { year: "2021", event: "Fahrgasse 14 opens — six seats, one machine." },
  { year: "2024", event: "The roastery moves to a 12 kg drum in Ostend." },
  { year: "2026", event: "NOIRÉ Studio: the menu, rendered in 3D." },
] as const;

/**
 * Brand story — a two-panel editorial spread: a typographic manifesto on ivory
 * paper, then a dark chronology. Server component: no client JS at all.
 */
export function StorySection() {
  return (
    <section id="story" aria-labelledby="story-heading" className="relative">
      {/* Ivory paper panel */}
      <div className="relative overflow-hidden bg-ivory text-espresso">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hairline-grid-light opacity-60"
        />

        <div className="relative mx-auto max-w-[1440px] px-[var(--gutter)] py-20 md:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-3" data-reveal="fade">
                <span className="numeral text-[0.6875rem] tracking-[0.2em] text-mocha">
                  06
                </span>
                <span aria-hidden="true" className="h-px w-8 bg-espresso/25" />
                <span className="eyebrow text-espresso-muted">Our Story</span>
              </div>

              <h2
                id="story-heading"
                className="display-section mt-6 max-w-[13ch] text-espresso"
                data-reveal="up"
              >
                Dark by design.{" "}
                <span className="serif-italic text-mocha">Warm by nature.</span>
              </h2>

              <p
                className="body-editorial mt-6 max-w-[40ch] text-espresso-muted"
                data-reveal="up"
              >
                NOIRÉ began as a correction: too much of the coffee we were
                served was loud, sweet, and hiding something. So we built the
                opposite — a room with bad lighting and very good coffee, where
                the only thing on the wall is the roast date.
              </p>

              <p className="mt-4 max-w-[40ch] text-[0.9375rem] leading-[1.8] text-espresso-muted">
                Ten years later the room is bigger, the drum is 12 kilos, and the
                menu is still fifteen drinks long. The correction holds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="#origins"
                  className="cta-fill-dark group inline-flex min-h-[48px] items-center gap-3 border border-espresso/25 px-6 text-[0.8125rem] font-medium tracking-[0.05em] text-espresso transition-colors duration-300 hover:text-ivory focus-visible:outline-offset-4"
                >
                  <span className="relative z-10">Shop the origins</span>
                  <span
                    aria-hidden="true"
                    className="relative z-10 transition-transform duration-500 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Link>
                <Link
                  href="#studio"
                  className="link-underline text-[0.8125rem] tracking-[0.03em] text-espresso-muted hover:text-espresso"
                >
                  Or open the studio
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[16/11] w-full overflow-hidden border border-hairline-light">
                <MediaFrame
                  src="/images/story/roastery.jpg"
                  alt="The NOIRÉ roastery: a drum roaster lit warmly against a dark workshop wall"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="h-full w-full"
                  imageClassName="transition-transform duration-[2000ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
                  fallbackLabel="The roastery — Ostend, Frankfurt"
                  monogram="N°"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/30 via-transparent to-transparent"
                />
                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 p-5">
                  <p className="text-[0.625rem] tracking-[0.16em] uppercase text-ivory/80">
                    Plate 06 — the drum, 11:40
                  </p>
                  <p className="text-[0.625rem] tracking-[0.16em] uppercase text-ivory/50">
                    Frankfurt am Main
                  </p>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-3">
                {PRINCIPLES.map((principle) => (
                  <div
                    key={principle.index}
                    className="border-t border-hairline-light pt-4"
                    data-reveal="fade"
                  >
                    <p className="numeral text-[0.625rem] tracking-[0.2em] text-mocha">
                      {principle.index}
                    </p>
                    <h3 className="mt-2 font-display text-[1.15rem] leading-tight text-espresso">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-[0.75rem] leading-[1.7] text-espresso-muted">
                      {principle.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dark chronology */}
      <div className="relative overflow-hidden bg-espresso-deep text-ivory">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_60%_at_18%_20%,rgba(118,81,58,0.22),transparent_68%)]"
        />
        <div className="relative mx-auto max-w-[1440px] px-[var(--gutter)] py-16 md:py-24">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-3">
              <p className="eyebrow text-cream-faint">Chronology</p>
              <p className="mt-3 max-w-[22ch] font-display text-2xl leading-tight text-cream">
                Ten years, five moments worth keeping.
              </p>
            </div>

            <ul className="md:col-span-9">
              {TIMELINE.map((entry) => (
                <li
                  key={entry.year}
                  className="group flex items-baseline gap-6 border-b border-hairline-dark py-5 first:border-t last:border-b-0 sm:gap-12"
                >
                  <span className="numeral w-16 shrink-0 text-lg text-copper/80 tabular-nums transition-colors duration-500 group-hover:text-copper">
                    {entry.year}
                  </span>
                  <span className="text-[0.9375rem] leading-relaxed text-cream-muted transition-colors duration-500 group-hover:text-ivory">
                    {entry.event}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
