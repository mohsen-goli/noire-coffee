"use client";

import { useMemo, useState } from "react";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { FlavourCompass } from "@/components/ui/FlavourCompass";
import { useCartActions } from "@/context/CartContext";
import { BEAN_ORIGINS, PROCESS_LABELS, ROAST_LEVEL_LABELS } from "@/data/origins";
import { formatPrice, formatWeightGrams } from "@/lib/format";

/**
 * Single-origin showcase.
 *
 * Layout intent: a two-column editorial spread where the left column is a
 * number-led index and the right is a full-bleed farm card. Selection is
 * keyboard-navigable (roving tablist semantics via aria-selected buttons).
 */
export function OriginsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const { addBean, openCart } = useCartActions();

  const active = BEAN_ORIGINS[activeIndex];

  const stats = useMemo(
    () => [
      { label: "Altitude", value: `${active.altitudeMeters.toLocaleString("en-US")} m` },
      { label: "Process", value: PROCESS_LABELS[active.processMethod] },
      { label: "Roast", value: ROAST_LEVEL_LABELS[active.roastLevel] },
      { label: "Varietal", value: active.varietal.split(",")[0] },
    ],
    [active],
  );

  const handleAdd = () => {
    const accepted = addBean(active, 1);
    if (accepted) {
      setAddedId(active.id);
      openCart();
      window.setTimeout(() => setAddedId((prev) => (prev === active.id ? null : prev)), 2400);
    }
  };

  return (
    <section
      id="origins"
      aria-labelledby="origins-heading"
      className="relative bg-espresso text-ivory"
    >
      {/* Warm transitional light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_82%_8%,rgba(118,81,58,0.34),transparent_64%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cream/20 to-transparent"
      />

      <div className="relative mx-auto max-w-[1440px] px-[var(--gutter)] py-20 md:py-28">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <div className="flex items-center gap-3" data-reveal="fade">
              <span className="numeral text-[0.6875rem] tracking-[0.2em] text-copper">
                04
              </span>
              <span aria-hidden="true" className="h-px w-8 bg-cream/25" />
              <span className="eyebrow text-cream-muted">Coffee Origins</span>
            </div>

            <h2
              id="origins-heading"
              className="display-section mt-5 max-w-[19ch] text-ivory"
              data-reveal="up"
            >
              Six farms.{" "}
              <span className="serif-italic text-cream">Six arguments.</span>
            </h2>
          </div>

          <div className="md:col-span-5 md:pb-2">
            <p
              className="body-editorial max-w-[44ch] text-cream-muted"
              data-reveal="up"
            >
              We buy small, direct, and repeatedly — the same lots year after
              year where the farm allows it. Every bag is roasted in Frankfurt
              and stamped with its rest date.
            </p>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 border-t border-hairline-dark pt-10 lg:grid-cols-12 lg:gap-12">
          {/* Index column */}
          <div className="lg:col-span-4">
            <p className="eyebrow text-cream-faint">The current offer</p>

            <ul
              className="mt-5 border-t border-hairline-dark"
              aria-label="Coffee origins"
            >
              {BEAN_ORIGINS.map((origin, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={origin.id} className="border-b border-hairline-dark">
                    <button
                      type="button"
                      aria-expanded={isActive}
                      aria-controls={`origin-panel-${origin.id}`}
                      id={`origin-tab-${origin.id}`}
                      onClick={() => setActiveIndex(index)}
                      className="group flex w-full items-center justify-between gap-4 py-4 text-left focus-visible:outline-offset-2"
                    >
                      <span className="flex min-w-0 items-baseline gap-4">
                        <span
                          className={[
                            "numeral shrink-0 text-[0.6875rem] tracking-[0.16em] transition-colors duration-300",
                            isActive
                              ? "text-copper"
                              : "text-cream/25 group-hover:text-cream/50",
                          ].join(" ")}
                        >
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span>
                          <span
                            className={[
                              "block font-display text-[1.3rem] leading-tight transition-colors duration-300",
                              isActive
                                ? "text-ivory"
                                : "text-cream-muted group-hover:text-cream",
                            ].join(" ")}
                          >
                            {origin.name}
                          </span>
                          <span className="mt-1 block text-[0.6875rem] tracking-[0.06em] uppercase text-cream/35">
                            {origin.originCountry} ·{" "}
                            {ROAST_LEVEL_LABELS[origin.roastLevel]}
                          </span>
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className={[
                          "h-px shrink-0 transition-all duration-500",
                          isActive
                            ? "w-8 bg-copper"
                            : "w-4 bg-cream/20 group-hover:w-6 group-hover:bg-cream/40",
                        ].join(" ")}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 border border-hairline-dark p-5">
              <p className="eyebrow text-cream-faint">Roastery note</p>
              <p className="mt-3 text-[0.8125rem] leading-relaxed text-cream-muted">
                Bags rest 5–7 days before shipping. Whole bean only — we will
                grind to a stated method at the counter, never in advance.
              </p>
            </div>
          </div>

          {/* Active origin panel */}
          <div className="lg:col-span-8">
            <div
              key={active.id}
              id={`origin-panel-${active.id}`}
              role="region"
              aria-labelledby={`origin-tab-${active.id}`}
              aria-live="polite"
              className="grid grid-cols-1 gap-8 focus-visible:outline-none md:grid-cols-2"
            >
              <div className="relative">
                <div className="relative aspect-[4/5] w-full overflow-hidden border border-hairline-dark">
                  <MediaFrame
                    src={active.imageSrc}
                    alt={active.imageAlt}
                    sizes="(max-width: 768px) 100vw, 30vw"
                    className="h-full w-full"
                    imageClassName="animate-[noire-fade-in_900ms_ease-out]"
                    fallbackLabel={`${active.originCountry} · ${active.region}`}
                    monogram={active.originCountry.slice(0, 2).toUpperCase()}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso-deep/80 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                    <p className="text-[0.625rem] tracking-[0.16em] uppercase text-cream/70">
                      {active.region}
                    </p>
                    <p className="text-[0.625rem] tracking-[0.16em] uppercase text-cream/40">
                      {active.harvestYear}
                    </p>
                  </div>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
                  {stats.map((stat) => (
                    <div key={stat.label} className="border-t border-hairline-dark pt-3">
                      <dt className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                        {stat.label}
                      </dt>
                      <dd className="mt-1 font-display text-base text-cream">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="flex flex-col">
                <h3 className="font-display text-[clamp(1.9rem,3vw,2.6rem)] leading-[1.02] tracking-[-0.02em] text-ivory">
                  {active.name}
                </h3>
                <p className="mt-2 text-[0.75rem] tracking-[0.08em] uppercase text-copper">
                  {active.subtitle}
                </p>

                <p className="mt-5 text-[0.9375rem] leading-[1.78] text-cream-muted">
                  {active.description}
                </p>

                <p className="mt-4 border-l border-cream/15 pl-4 text-[0.8125rem] leading-[1.75] text-cream/45 italic">
                  {active.story}
                </p>

                <div className="mt-6">
                  <p className="eyebrow text-cream-faint">On the palate</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {active.tastingNotes.map((note) => (
                      <li
                        key={note}
                        className="border border-hairline-dark px-2.5 py-1 text-[0.6875rem] tracking-[0.04em] text-cream"
                      >
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <FlavourCompass profile={active.profile} />
                </div>

                <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-hairline-dark pt-5 md:pt-6">
                  <div>
                    <p className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                      {formatWeightGrams(active.weightGrams)} · whole bean
                    </p>
                    <p className="mt-1 font-display text-2xl text-ivory tabular-nums">
                      {formatPrice(active.priceCents)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdd}
                    className="group inline-flex min-h-[48px] items-center justify-center gap-3 bg-cream px-6 text-[0.8125rem] font-medium tracking-[0.05em] text-espresso transition-colors hover:bg-ivory focus-visible:outline-offset-4"
                  >
                    {addedId === active.id ? "Added to bag" : "Add to bag"}
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-500 group-hover:translate-x-1"
                    >
                      {addedId === active.id ? "✓" : "→"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <p className="sr-only" aria-live="polite">
              Showing {active.name} from {active.region}, {active.originCountry}.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
