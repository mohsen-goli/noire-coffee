"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCartActions } from "@/context/CartContext";
import {
  CUP_SIZE_MAP,
  CUP_SIZE_OPTIONS,
  ICE_OPTIONS,
  MILK_MAP,
  MILK_OPTIONS,
  SWEETNESS_MAP,
  SWEETNESS_OPTIONS,
  TOPPING_MAP,
  TOPPING_OPTIONS,
} from "@/data/customizerOptions";
import { useMenu } from "@/components/menu/MenuContext";
import {
  calculateDrinkPriceCents,
  validateDrinkModifications,
} from "@/lib/pricing";
import { formatPrice, formatVolumeMl } from "@/lib/format";
import type {
  CupSizeId,
  DrinkModifications,
  IceLevel,
  MilkTypeId,
  SweetnessLevel,
  ToppingId,
} from "@/types/customizer";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Recipe detail + constrained modification sheet.
 *
 * Only options permitted by the recipe's `allowedModifications` are offered —
 * this is a curated menu, not a build-your-own-coffee engine. Prices are
 * recomputed with the same pure function the cart uses, so the number on the
 * button is always the number in the bag.
 */
export function ProductDialog() {
  const { selected, closeProduct } = useMenu();
  const { addDrink, openCart } = useCartActions();

  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  const product = selected;

  // Draft state is keyed by recipe id, so opening another drink resets the
  // sheet during render rather than through a state-syncing effect.
  const [draft, setDraft] = useState<{
    productId: string;
    mods: DrinkModifications;
    quantity: number;
    feedback: string | null;
  } | null>(null);

  const draftForProduct =
    product && draft?.productId === product.id ? draft : null;

  const mods: DrinkModifications | null =
    draftForProduct?.mods ?? (product ? product.defaultRecipe : null);

  const quantity = draftForProduct?.quantity ?? 1;
  const feedback = draftForProduct?.feedback ?? null;

  const setMods = (next: DrinkModifications) =>
    product &&
    setDraft({
      productId: product.id,
      mods: next,
      quantity,
      feedback: null,
    });

  const setQuantity = (next: number | ((prev: number) => number)) =>
    product &&
    setDraft({
      productId: product.id,
      mods: mods ?? product.defaultRecipe,
      quantity: typeof next === "function" ? next(quantity) : next,
      feedback,
    });

  const setFeedback = (next: string | null) =>
    product &&
    setDraft({
      productId: product.id,
      mods: mods ?? product.defaultRecipe,
      quantity,
      feedback: next,
    });

  const priceCents = useMemo(() => {
    if (!product || !mods) {
      return product?.basePriceCents ?? 0;
    }
    const validation = validateDrinkModifications(product, mods);
    return calculateDrinkPriceCents(product, validation.resolved);
  }, [product, mods]);

  const issue = useMemo(() => {
    if (!product || !mods) {
      return null;
    }
    const validation = validateDrinkModifications(product, mods);
    return validation.issues[0]?.message ?? null;
  }, [product, mods]);

  // Modal behaviour: scroll lock, escape, focus trap, focus restore.
  useEffect(() => {
    if (!product) {
      return;
    }

    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = window.requestAnimationFrame(() => {
      closeRef.current?.focus();
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeProduct();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }

      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => el.getClientRects().length > 0);

      if (focusables.length === 0) {
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus?.();
    };
  }, [product, closeProduct]);

  if (!product || typeof document === "undefined") {
    return null;
  }

  const allowed = product.allowedModifications;
  const sizes = CUP_SIZE_OPTIONS.filter(
    (option) => option.available && allowed.sizes.includes(option.id),
  );
  const milks = MILK_OPTIONS.filter(
    (option) => option.available && allowed.milks.includes(option.id),
  );
  const ices = ICE_OPTIONS.filter((option) =>
    allowed.iceLevels.includes(option.id),
  );
  const sweetnessLevels = SWEETNESS_OPTIONS.filter((option) =>
    allowed.sweetnessLevels.includes(option.id),
  );
  const toppings = TOPPING_OPTIONS.filter(
    (option) => option.available && allowed.toppings.includes(option.id),
  );

  const resolved = mods ?? product.defaultRecipe;

  const toggleTopping = (id: ToppingId) => {
    const current = mods ?? product.defaultRecipe;
    const has = current.toppings.includes(id);

    if (has) {
      setMods({
        ...current,
        toppings: current.toppings.filter((t) => t !== id),
      });
      return;
    }

    if (current.toppings.length >= allowed.maxToppings) {
      setFeedback(
        allowed.maxToppings === 1
          ? "This recipe takes one finishing touch."
          : `This recipe takes up to ${allowed.maxToppings} finishing touches.`,
      );
      return;
    }

    setMods({ ...current, toppings: [...current.toppings, id] });
  };

  const handleAdd = () => {
    const result = addDrink(product, resolved, quantity);
    if (!result.accepted) {
      setFeedback(
        result.issues[0]?.message ??
          "This combination is not available for this recipe.",
      );
      return;
    }
    setFeedback(null);
    closeProduct();
    openCart();
  };

  return createPortal(
    <div className="fixed inset-0 z-[85] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close recipe details"
        onClick={closeProduct}
        className="absolute inset-0 cursor-default bg-espresso-void/80 backdrop-blur-[3px]"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="relative z-10 flex max-h-[92svh] w-full max-w-[62rem] flex-col overflow-hidden border border-hairline-dark bg-espresso-deep text-ivory shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] sm:max-h-[88svh]"
      >
        {/* Header strip */}
        <div className="flex items-start justify-between gap-4 border-b border-hairline-dark px-6 py-5 sm:px-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow text-copper">
                {product.category === "espresso"
                  ? "Espresso"
                  : product.category === "signature-milk"
                    ? "Milk & Signature"
                    : "Cold & Tonic"}
              </span>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-cream/30" />
              <span className="text-[0.6875rem] tracking-[0.08em] text-cream-faint tabular-nums">
                {formatVolumeMl(product.volumeMl)} · {product.caffeineMg} mg caffeine
              </span>
            </div>
            <h2
              id={titleId}
              className="mt-2 truncate font-display text-[clamp(1.7rem,3vw,2.4rem)] leading-tight text-ivory"
            >
              {product.name}
            </h2>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={closeProduct}
            aria-label="Close"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-hairline-dark text-cream transition-colors hover:border-cream/50 hover:text-ivory focus-visible:outline-offset-2"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              className="h-4 w-4"
            >
              <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* Editorial side */}
          <div className="border-b border-hairline-dark bg-espresso px-6 py-7 sm:px-8 md:border-b-0 md:border-r">
            <p
              id={descId}
              className="text-[0.9375rem] leading-[1.78] text-cream-muted"
            >
              {product.description}
            </p>

            <div className="mt-6">
              <p className="eyebrow text-cream-faint">Tasting notes</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {product.tastingNotes.map((note) => (
                  <li
                    key={note}
                    className="border border-hairline-dark px-3 py-1.5 text-[0.6875rem] tracking-[0.06em] text-cream"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            </div>

            <dl className="mt-7 grid grid-cols-2 gap-4 border-t border-hairline-dark pt-5">
              <div>
                <dt className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                  Base price
                </dt>
                <dd className="mt-1 font-display text-xl text-cream tabular-nums">
                  {formatPrice(product.basePriceCents)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                  Default build
                </dt>
                <dd className="mt-1 text-[0.8125rem] leading-snug text-cream-muted">
                  {CUP_SIZE_MAP[product.defaultRecipe.size].label.split(" (")[0]} ·{" "}
                  {MILK_MAP[product.defaultRecipe.milk].label.split(" (")[0]}
                </dd>
              </div>
            </dl>

            <p className="mt-7 border-t border-hairline-dark pt-5 text-[0.6875rem] leading-relaxed tracking-[0.02em] text-cream/35">
              A curated recipe — you can adjust the build within the limits our
              baristas set for this drink. No checkout is processed in this demo.
            </p>
          </div>

          {/* Configurator */}
          <div className="px-6 py-7 sm:px-8">
            <OptionGroup label="Size" hint="Ceramic or glass by build">
              {sizes.map((option) => (
                <OptionPill
                  key={option.id}
                  label={option.label}
                  selected={resolved.size === option.id}
                  onClick={() =>
                    setMods({ ...resolved, size: option.id as CupSizeId })
                  }
                />
              ))}
            </OptionGroup>

            <OptionGroup label="Milk" hint="Steamed to 60 °C">
              {milks.map((option) => (
                <OptionPill
                  key={option.id}
                  label={option.label}
                  selected={resolved.milk === option.id}
                  onClick={() =>
                    setMods({ ...resolved, milk: option.id as MilkTypeId })
                  }
                />
              ))}
            </OptionGroup>

            <OptionGroup label="Serve" hint="Vessel follows temperature">
              {ices.map((option) => (
                <OptionPill
                  key={option.id}
                  label={option.label}
                  selected={resolved.ice === option.id}
                  onClick={() =>
                    setMods({ ...resolved, ice: option.id as IceLevel })
                  }
                />
              ))}
            </OptionGroup>

            <OptionGroup label="Sweetness" hint="Raw cane">
              {sweetnessLevels.map((option) => (
                <OptionPill
                  key={option.id}
                  label={SWEETNESS_MAP[option.id].label}
                  selected={resolved.sweetness === option.id}
                  onClick={() =>
                    setMods({
                      ...resolved,
                      sweetness: option.id as SweetnessLevel,
                    })
                  }
                />
              ))}
            </OptionGroup>

            {toppings.length > 0 ? (
              <OptionGroup
                label="Finishing"
                hint={`Up to ${allowed.maxToppings}`}
              >
                {toppings.map((option) => (
                  <OptionPill
                    key={option.id}
                    label={`${TOPPING_MAP[option.id].label}${
                      option.priceDeltaCents > 0
                        ? ` +${formatPrice(option.priceDeltaCents)}`
                        : ""
                    }`}
                    selected={resolved.toppings.includes(option.id)}
                    onClick={() => toggleTopping(option.id)}
                  />
                ))}
              </OptionGroup>
            ) : null}
          </div>
        </div>

        {/* Footer / add to bag */}
        <div className="border-t border-hairline-dark bg-espresso px-6 py-5 sm:px-8">
          {feedback ? (
            <p
              role="status"
              aria-live="polite"
              className="mb-3 text-[0.75rem] tracking-[0.02em] text-sand"
            >
              {feedback}
            </p>
          ) : issue ? (
            <p className="mb-3 text-[0.75rem] text-sand">{issue}</p>
          ) : null}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className="inline-flex items-center border border-hairline-dark"
                role="group"
                aria-label="Quantity"
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="h-11 w-11 text-cream transition-colors hover:bg-cream/5 disabled:opacity-30"
                >
                  −
                </button>
                <span className="min-w-8 text-center text-sm tabular-nums text-ivory">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  disabled={quantity >= 20}
                  aria-label="Increase quantity"
                  className="h-11 w-11 text-cream transition-colors hover:bg-cream/5 disabled:opacity-30"
                >
                  +
                </button>
              </div>

              <div className="text-right sm:text-left">
                <p className="text-[0.5625rem] tracking-[0.18em] uppercase text-cream/35">
                  Total
                </p>
                <p className="font-display text-2xl leading-none text-ivory tabular-nums">
                  {formatPrice(priceCents * quantity)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="group inline-flex min-h-[52px] items-center justify-center gap-3 bg-cream px-8 text-sm font-medium tracking-[0.06em] text-espresso transition-colors hover:bg-ivory focus-visible:outline-offset-4"
            >
              Add to bag
              <span
                aria-hidden="true"
                className="transition-transform duration-500 group-hover:translate-x-1"
              >
                →
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function OptionGroup({
  label,
  hint,
  children,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <fieldset className="mb-6 last:mb-0">
      <legend className="mb-3 flex w-full items-baseline justify-between gap-3">
        <span className="text-[0.625rem] tracking-[0.18em] uppercase text-cream">
          {label}
        </span>
        {hint ? (
          <span className="text-[0.5625rem] tracking-[0.1em] uppercase text-cream/30">
            {hint}
          </span>
        ) : null}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function OptionPill({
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
        "min-h-[40px] border px-3.5 text-[0.75rem] tracking-[0.02em] transition-all duration-300 focus-visible:outline-offset-2",
        selected
          ? "border-cream bg-cream text-espresso"
          : "border-hairline-dark text-cream-muted hover:border-cream/45 hover:text-ivory",
      ].join(" ")}
    >
      {label}
    </button>
  );
}
