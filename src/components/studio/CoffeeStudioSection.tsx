"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { FlavourCompass } from "@/components/ui/FlavourCompass";
import {
  CUP_SIZE_OPTIONS,
  ICE_OPTIONS,
  MILK_OPTIONS,
  TOPPING_MAP,
} from "@/data/customizerOptions";
import { DRINK_CATALOG } from "@/data/menu";
import { useCartActions } from "@/context/CartContext";
import { useIsClient } from "@/hooks/useIsClient";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useWebGLSupport } from "@/hooks/useWebGLSupport";
import { formatPrice, formatVolumeMl } from "@/lib/format";
import { calculateDrinkPriceCents, validateDrinkModifications } from "@/lib/pricing";
import type { DrinkModifications, CupSizeId, MilkTypeId, IceLevel } from "@/types/customizer";

const StudioCanvas = dynamic(
  () => import("@/components/three/StudioCanvas").then((mod) => mod.StudioCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex items-center justify-center bg-espresso-deep">
        <div className="studio-loading h-14 w-14 rounded-full border border-cream/20" />
      </div>
    ),
  },
);

const QUICK_SELECTION = DRINK_CATALOG.filter((drink) =>
  ["noire-espresso", "flat-white-ivory", "mocha-nocturne", "eighteen-hour-cold-brew", "yuzu-espresso-tonic", "velvet-ristretto"].includes(
    drink.id,
  ),
);

/**
 * NOIRÉ Studio — the interactive 3D presentation layer.
 *
 * A curated rail of recipes (not a builder): pick a drink, adjust within the
 * recipe's permitted limits, watch the cup update in WebGL, add to bag.
 */
export function CoffeeStudioSection() {
  const [activeId, setActiveId] = useState(QUICK_SELECTION[0]?.id ?? "");
  const [recipe, setRecipe] = useState<DrinkModifications>(
    QUICK_SELECTION[0]?.defaultRecipe ?? {
      size: "regular",
      milk: "whole",
      sweetness: 0,
      ice: "hot",
      toppings: [],
    },
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  const { addDrink, openCart } = useCartActions();
  const reducedMotion = useReducedMotion();
  const webgl = useWebGLSupport();
  const mounted = useIsClient();

  const product = useMemo(
    () => DRINK_CATALOG.find((drink) => drink.id === activeId) ?? QUICK_SELECTION[0],
    [activeId],
  );

  const selectProduct = (id: string) => {
    const next = DRINK_CATALOG.find((drink) => drink.id === id);
    if (!next) return;
    setActiveId(id);
    setRecipe({ ...next.defaultRecipe });
    setFeedback(null);
    setJustAdded(false);
  };

  const validation = useMemo(
    () => validateDrinkModifications(product, recipe),
    [product, recipe],
  );

  const priceCents = useMemo(
    () => calculateDrinkPriceCents(product, validation.resolved),
    [product, validation.resolved],
  );

  const allowed = product.allowedModifications;
  const sizes = CUP_SIZE_OPTIONS.filter((o) => allowed.sizes.includes(o.id));
  const milks = MILK_OPTIONS.filter((o) => allowed.milks.includes(o.id));
  const ices = ICE_OPTIONS.filter((o) => allowed.iceLevels.includes(o.id));
  const toppings = Array.from(
    new Set([...allowed.toppings, ...recipe.toppings]),
  ).filter((id) => TOPPING_MAP[id] !== undefined);

  const updateRecipe = (patch: Partial<DrinkModifications>) => {
    setRecipe((prev) => ({ ...prev, ...patch }));
    setFeedback(null);
    setJustAdded(false);
  };

  const handleAdd = () => {
    const result = addDrink(product, recipe, 1);
    if (!result.accepted) {
      setFeedback(
        result.issues[0]?.message ?? "This build is not available.",
      );
      return;
    }
    setFeedback(null);
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 2400);
  };

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="relative overflow-hidden bg-espresso-void text-ivory"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_52%_46%,rgba(118,81,58,0.3),transparent_68%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hairline-grid opacity-25"
      />

      <div className="relative mx-auto max-w-[1440px] px-[var(--gutter)] py-20 md:py-28">
        {/* Heading */}
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3" data-reveal="fade">
              <span className="numeral text-[0.6875rem] tracking-[0.2em] text-copper">
                05
              </span>
              <span aria-hidden="true" className="h-px w-8 bg-cream/25" />
              <span className="eyebrow text-cream-muted">NOIRÉ Studio</span>
            </div>
            <h2
              id="studio-heading"
              className="display-section mt-5 max-w-[20ch] text-ivory"
              data-reveal="up"
            >
              See it poured{" "}
              <span className="serif-italic text-cream">before you order.</span>
            </h2>
          </div>

          <p
            className="max-w-[38ch] text-[0.875rem] leading-relaxed text-cream-muted md:pb-2 md:text-right"
            data-reveal="fade"
          >
            Six house recipes rendered in real time. Change size, milk or ice and
            the stoneware, glass and crema respond — then send it straight to your
            bag.
          </p>
        </div>

        {/* Studio shell */}
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden border border-hairline-dark bg-hairline-dark lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,22rem)]">
          {/* Recipe rail */}
          <div className="bg-espresso-deep p-5 lg:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="eyebrow text-cream-faint">The rail</p>
              <span className="text-[0.5625rem] tracking-[0.14em] uppercase text-cream/25">
                {QUICK_SELECTION.length} pieces
              </span>
            </div>

            <ul className="mt-4 border-t border-hairline-dark" role="list">
              {QUICK_SELECTION.map((drink, index) => {
                const isActive = drink.id === activeId;
                return (
                  <li
                    key={drink.id}
                    className="border-b border-hairline-dark last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => selectProduct(drink.id)}
                      aria-pressed={isActive}
                      className="group flex w-full items-center gap-3 py-3.5 text-left focus-visible:outline-offset-2"
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          "h-1.5 w-1.5 shrink-0 rounded-full transition-all duration-500",
                          isActive
                            ? "scale-100 bg-copper"
                            : "scale-75 bg-cream/20 group-hover:bg-cream/45",
                        ].join(" ")}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={[
                            "block truncate font-display text-[1.0625rem] leading-tight transition-colors duration-300",
                            isActive
                              ? "text-ivory"
                              : "text-cream-muted group-hover:text-cream",
                          ].join(" ")}
                        >
                          {drink.name}
                        </span>
                        <span className="mt-0.5 block text-[0.5625rem] tracking-[0.12em] uppercase text-cream/30">
                          {formatPrice(drink.basePriceCents)} ·{" "}
                          {formatVolumeMl(drink.volumeMl)}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={[
                          "shrink-0 text-[0.5625rem] tabular-nums transition-colors duration-300",
                          isActive ? "text-copper" : "text-cream/20",
                        ].join(" ")}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 border-t border-hairline-dark pt-4">
              <p className="text-[0.625rem] leading-relaxed text-cream/30">
                Drag across the stage to orbit. Reduced-motion preferences are
                respected automatically.
              </p>
            </div>
          </div>

          {/* 3D stage */}
          <div className="relative min-h-[26rem] bg-[radial-gradient(circle_at_50%_45%,#241610,#0e0805_75%)] lg:min-h-[34rem]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 border border-white/[0.03]"
            />

            {mounted && webgl ? (
              <StudioCanvas
                product={product}
                recipe={validation.resolved}
                reducedMotion={reducedMotion}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="relative h-28 w-28">
                  <div className="absolute inset-0 rounded-full border border-cream/15" />
                  <div className="pulse-ring absolute inset-0 rounded-full border border-cream/20" />
                  <div className="absolute inset-6 rounded-full border border-cream/10 bg-[radial-gradient(circle_at_50%_40%,#5b3a24,#1b100b)]" />
                </div>
                <p className="text-[0.625rem] tracking-[0.24em] uppercase text-cream/40">
                  {mounted ? "WebGL unavailable — recipe listed" : "Preparing the stage"}
                </p>
              </div>
            )}

            {/* Stage HUD */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-5">
              <div>
                <p className="text-[0.5625rem] tracking-[0.24em] uppercase text-cream/35">
                  Live material
                </p>
                <p className="mt-1 text-[0.6875rem] tracking-[0.06em] text-cream/60">
                  {product.name}
                </p>
              </div>
              <p className="hidden text-right text-[0.5625rem] leading-relaxed tracking-[0.18em] uppercase text-cream/25 sm:block">
                Stoneware / glass
                <br />
                by temperature
              </p>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-4 bg-gradient-to-t from-espresso-void/90 to-transparent p-5 pt-16">
              <p className="text-[0.625rem] tracking-[0.16em] uppercase text-cream/40">
                {product.tastingNotes.slice(0, 2).join(" · ")}
              </p>
              <p className="font-display text-lg text-cream tabular-nums">
                {formatPrice(priceCents)}
              </p>
            </div>
          </div>

          {/* Recipe sheet */}
          <div className="flex flex-col bg-espresso-deep p-5 lg:p-6">
            <div>
              <p className="eyebrow text-cream-faint">Specification</p>
              <h3 className="mt-2 font-display text-[1.65rem] leading-tight text-ivory">
                {product.name}
              </h3>
              <p className="mt-1 text-[0.6875rem] tracking-[0.08em] uppercase text-copper">
                {product.subtitle}
              </p>
              <p className="mt-3 text-[0.8125rem] leading-relaxed text-cream-muted">
                {product.description}
              </p>
            </div>

            <div className="mt-5">
              <FlavourCompass profile={product.profile} compact />
            </div>

            <div className="mt-6 space-y-5">
              <StudioOptionGroup label="Size">
                {sizes.map((option) => (
                  <StudioPill
                    key={option.id}
                    label={option.label.replace(/\s*\(.*\)/, "")}
                    selected={validation.resolved.size === option.id}
                    onClick={() =>
                      updateRecipe({ size: option.id as CupSizeId })
                    }
                  />
                ))}
              </StudioOptionGroup>

              <StudioOptionGroup label="Milk">
                {milks.map((option) => (
                  <StudioPill
                    key={option.id}
                    label={option.label.split(" (")[0].replace("Artisanal ", "")}
                    selected={validation.resolved.milk === option.id}
                    onClick={() =>
                      updateRecipe({ milk: option.id as MilkTypeId })
                    }
                  />
                ))}
              </StudioOptionGroup>

              <StudioOptionGroup label="Serve">
                {ices.map((option) => (
                  <StudioPill
                    key={option.id}
                    label={option.label.replace("Served ", "")}
                    selected={validation.resolved.ice === option.id}
                    onClick={() => updateRecipe({ ice: option.id as IceLevel })}
                  />
                ))}
              </StudioOptionGroup>

              <StudioOptionGroup label="Finishing">
                {toppings.map((id) => {
                  const topping = TOPPING_MAP[id];
                  const selected = validation.resolved.toppings.includes(id);
                  return (
                    <StudioPill
                      key={id}
                      label={topping.label.replace("Valrhona ", "").replace("Madagascar ", "")}
                      selected={selected}
                      onClick={() => {
                        if (selected) {
                          updateRecipe({
                            toppings: validation.resolved.toppings.filter(
                              (t) => t !== id,
                            ),
                          });
                        } else if (
                          validation.resolved.toppings.length < allowed.maxToppings
                        ) {
                          updateRecipe({
                            toppings: [...validation.resolved.toppings, id],
                          });
                        } else {
                          setFeedback(
                            `This recipe takes up to ${allowed.maxToppings} finishing touches.`,
                          );
                        }
                      }}
                    />
                  );
                })}
              </StudioOptionGroup>
            </div>

            <div className="mt-auto pt-7">
              {feedback ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="mb-3 text-[0.6875rem] leading-relaxed text-sand"
                >
                  {feedback}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-3 border-t border-hairline-dark pt-4">
                <div>
                  <p className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                    Total
                  </p>
                  <p className="font-display text-2xl leading-none text-ivory tabular-nums">
                    {formatPrice(priceCents)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="group inline-flex min-h-[48px] items-center justify-center gap-2.5 bg-cream px-6 text-[0.8125rem] font-medium tracking-[0.05em] text-espresso transition-colors hover:bg-ivory focus-visible:outline-offset-4"
                >
                  {justAdded ? "In your bag" : "Add to bag"}
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-500 group-hover:translate-x-1"
                  >
                    {justAdded ? "✓" : "→"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StudioOptionGroup({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[0.5625rem] tracking-[0.18em] uppercase text-cream/40">
        {label}
      </legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}

function StudioPill({
  label,
  selected,
  onClick,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={[
        "min-h-[36px] border px-2.5 text-[0.6875rem] tracking-[0.02em] transition-all duration-300 focus-visible:outline-offset-2",
        selected
          ? "border-cream bg-cream text-espresso"
          : "border-hairline-dark text-cream-muted hover:border-cream/45 hover:text-ivory",
      ].join(" ")}
    >
      {label}
    </button>
  );
}
