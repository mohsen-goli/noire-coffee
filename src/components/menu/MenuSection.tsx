"use client";

import { useMemo, useState } from "react";
import { MenuRow } from "@/components/menu/MenuRow";
import { ProductDialog } from "@/components/menu/ProductDialog";
import { useMenu } from "@/components/menu/MenuContext";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { FlavourCompass } from "@/components/ui/FlavourCompass";
import { DRINK_CATALOG, DRINK_CATEGORY_LABELS } from "@/data/menu";
import { formatPrice } from "@/lib/format";
import type { DrinkCategory, MenuCategory } from "@/types/menu";

const FILTERS: { id: "all" | DrinkCategory; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "espresso", label: "Espresso" },
  { id: "signature-milk", label: "Milk & Signature" },
  { id: "cold-brew", label: "Cold & Tonic" },
];

const CATEGORY_ORDER: DrinkCategory[] = [
  "espresso",
  "signature-milk",
  "cold-brew",
];

/**
 * Signature menu. 15 stated recipes, category filtering, a featured plate and
 * an accessible detail sheet. Data is imported on the client only because the
 * filter/add interactions need it — the shell remains server-rendered.
 */
export function MenuSection() {
  const [filter, setFilter] = useState<"all" | DrinkCategory>("all");
  const { openProduct } = useMenu();

  const visible = useMemo(() => {
    const list =
      filter === "all"
        ? DRINK_CATALOG
        : DRINK_CATALOG.filter((drink) => drink.category === filter);

    return [...list];
  }, [filter]);

  const featured = DRINK_CATALOG.find((drink) => drink.id === "mocha-nocturne");

  const counts = useMemo<Record<"all" | DrinkCategory, number>>(() => {
    return {
      all: DRINK_CATALOG.length,
      espresso: DRINK_CATALOG.filter((d) => d.category === "espresso").length,
      "signature-milk": DRINK_CATALOG.filter(
        (d) => d.category === "signature-milk",
      ).length,
      "cold-brew": DRINK_CATALOG.filter((d) => d.category === "cold-brew").length,
    };
  }, []);

  return (
    <>
      <section
        id="menu"
        aria-labelledby="menu-heading"
        className="relative bg-espresso-deep text-ivory"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cream/20 to-transparent"
        />

        <div className="mx-auto max-w-[1440px] px-[var(--gutter)] py-20 md:py-28">
          {/* Heading */}
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <div className="flex items-center gap-3" data-reveal="fade">
                <span className="numeral text-[0.6875rem] tracking-[0.2em] text-copper">
                  03
                </span>
                <span aria-hidden="true" className="h-px w-8 bg-cream/25" />
                <span className="eyebrow text-cream-muted">
                  The Signature Menu
                </span>
              </div>

              <h2
                id="menu-heading"
                className="display-section mt-5 max-w-[18ch] text-ivory"
                data-reveal="up"
              >
                {DRINK_CATALOG.length} recipes.{" "}
                <span className="serif-italic text-cream">No permutations.</span>
              </h2>
            </div>

            <div className="md:col-span-5 md:pb-2">
              <p
                className="body-editorial max-w-[42ch] text-cream-muted"
                data-reveal="up"
              >
                We publish a fixed menu and defend it. Each drink is a finished
                recipe you can tune within limits — never a blank canvas. Prices
                include oat, almond and coconut alternatives at no surcharge.
              </p>
            </div>
          </div>

          {/* Featured plate + filters */}
          <div className="mt-14 grid grid-cols-1 gap-10 border-t border-hairline-dark pt-10 lg:grid-cols-12 lg:gap-8">
            {featured ? (
              <div className="lg:col-span-5" data-reveal="mask">
                <button
                  type="button"
                  onClick={() => openProduct(featured)}
                  className="group relative block w-full overflow-hidden border border-hairline-dark text-left focus-visible:outline-offset-4"
                >
                  <div className="relative aspect-[4/5] w-full">
                    <MediaFrame
                      src={featured.imageSrc}
                      alt={featured.imageAlt}
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      priority
                      className="h-full w-full"
                      imageClassName="transition-transform duration-[1600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                      fallbackLabel="Mocha Nocturne · Valrhona 70%"
                      monogram="N°"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-espresso-deep via-espresso-deep/25 to-transparent"
                    />
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-7">
                    <p className="eyebrow text-copper">Editor&rsquo;s plate</p>
                    <h3 className="mt-2 font-display text-[1.9rem] leading-tight text-ivory">
                      {featured.name}
                    </h3>
                    <p className="mt-1.5 max-w-[32ch] text-[0.8125rem] leading-relaxed text-cream-muted">
                      {featured.subtitle}
                    </p>

                    <div className="mt-5 flex items-end justify-between gap-4 border-t border-cream/15 pt-4">
                      <FlavourCompass profile={featured.profile} compact />
                      <span className="shrink-0 font-display text-xl text-cream tabular-nums">
                        {formatPrice(featured.basePriceCents)}
                      </span>
                    </div>
                  </div>

                  <span className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center border border-cream/25 bg-espresso-deep/50 text-cream backdrop-blur-sm transition-all duration-500 group-hover:border-cream group-hover:bg-cream group-hover:text-espresso">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      className="h-4 w-4"
                    >
                      <path strokeLinecap="round" d="M7 17 17 7M9 7h8v8" />
                    </svg>
                  </span>
                </button>
              </div>
            ) : null}

            {/* Filters + list */}
            <div className="lg:col-span-7">
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-2"
                role="group"
                aria-label="Filter the menu by category"
                data-reveal="fade"
              >
                {FILTERS.map((item) => {
                  const isActive = filter === item.id;
                  return (
                    <button
                      key={item.id}
                      aria-pressed={isActive}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={[
                        "group inline-flex min-h-[42px] items-center gap-2 border px-4 text-[0.75rem] tracking-[0.04em] transition-all duration-300 focus-visible:outline-offset-2",
                        isActive
                          ? "border-cream bg-cream text-espresso"
                          : "border-hairline-dark text-cream-muted hover:border-cream/45 hover:text-ivory",
                      ].join(" ")}
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={[
                          "text-[0.625rem] tabular-nums",
                          isActive ? "text-espresso/50" : "text-cream/30",
                        ].join(" ")}
                      >
                        {counts[item.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className="mt-6 border-t border-hairline-dark"
                aria-live="polite"
              >
                {filter === "all" ? (
                  CATEGORY_ORDER.map((category) => {
                    const items = visible.filter(
                      (drink) => drink.category === category,
                    );
                    if (items.length === 0) {
                      return null;
                    }

                    return (
                      <div key={category} className="pt-6 first:pt-4">
                        <div className="flex items-baseline justify-between gap-4 pb-3">
                          <h3 className="eyebrow text-cream-faint">
                            {DRINK_CATEGORY_LABELS[category].label}
                          </h3>
                          <span className="hidden text-[0.625rem] tracking-[0.1em] uppercase text-cream/25 sm:block">
                            {DRINK_CATEGORY_LABELS[category].caption}
                          </span>
                        </div>
                        <ul className="divide-y divide-hairline-dark border-t border-hairline-dark">
                          {items.map((product) => (
                            <MenuRow
                              key={product.id}
                              product={product}
                              index={DRINK_CATALOG.findIndex(
                                (d) => d.id === product.id,
                              )}
                            />
                          ))}
                        </ul>
                      </div>
                    );
                  })
                ) : (
                  <ul className="divide-y divide-hairline-dark border-t border-hairline-dark">
                    {visible.map((product) => (
                      <MenuRow
                        key={product.id}
                        product={product}
                        index={DRINK_CATALOG.findIndex((d) => d.id === product.id)}
                      />
                    ))}
                  </ul>
                )}
              </div>

              <p className="mt-6 text-[0.6875rem] leading-relaxed text-cream/30">
                All drinks are 40 ml double-shot based unless noted. Oat, almond
                and coconut milk are included in the listed price. Ask the bar for
                a single-origin filter — it changes daily.
              </p>
            </div>
          </div>
        </div>
      </section>

      <ProductDialog />
    </>
  );
}

export type { MenuCategory };
