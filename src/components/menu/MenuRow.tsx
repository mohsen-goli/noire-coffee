"use client";

import { useState } from "react";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { useMenu } from "@/components/menu/MenuContext";
import { useCartActions } from "@/context/CartContext";
import { formatPrice, formatVolumeMl } from "@/lib/format";
import type { CoffeeProduct } from "@/types/menu";

export interface MenuRowProps {
  readonly product: CoffeeProduct;
  readonly index: number;
}

/**
 * Editorial menu row: numbered, hairline-ruled, with an inline quick-add.
 * The whole row is a button that opens the recipe sheet; quick-add is a
 * nested control with its own handler and hit area.
 */
export function MenuRow({ product, index }: MenuRowProps) {
  const { openProduct } = useMenu();
  const { addDrink, openCart } = useCartActions();
  const [added, setAdded] = useState(false);

  const handleQuickAdd = () => {
    const result = addDrink(product, product.defaultRecipe, 1);
    setAdded(result.accepted);
    if (result.accepted) {
      openCart();
      window.setTimeout(() => setAdded(false), 2200);
    }
  };

  return (
    <li className="group relative">
      <div className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 py-6 md:grid-cols-[2.5rem_1fr_auto_auto] md:gap-x-8 md:py-7">
        {/* Index */}
        <span
          aria-hidden="true"
          className="numeral hidden text-[0.6875rem] tracking-[0.16em] text-cream/25 transition-colors duration-500 group-hover:text-copper md:block"
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        {/* Thumb + name */}
        <button
          type="button"
          onClick={() => openProduct(product)}
          className="col-span-2 flex items-center gap-4 text-left focus-visible:outline-offset-4 md:col-span-1"
        >
          <span className="relative block h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden border border-hairline-dark transition-colors duration-500 group-hover:border-cream/30">
            <MediaFrame
              src={product.imageSrc}
              alt={product.imageAlt}
              sizes="72px"
              className="h-full w-full"
              imageClassName="scale-100 transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]"
              monogram="N"
            />
          </span>

          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-[1.35rem] leading-tight tracking-[-0.01em] text-ivory transition-colors duration-300 group-hover:text-cream md:text-[1.5rem]">
                {product.name}
              </span>
              {product.featured ? (
                <span className="border border-copper/40 px-1.5 py-0.5 text-[0.5rem] tracking-[0.16em] uppercase text-copper">
                  Signature
                </span>
              ) : null}
            </span>
            <span className="mt-1 block text-[0.75rem] leading-relaxed tracking-[0.02em] text-cream-faint">
              {product.subtitle}
            </span>
            <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.625rem] tracking-[0.08em] uppercase text-cream/30">
              {product.tastingNotes.slice(0, 3).map((note, i) => (
                <span key={note} className="flex items-center gap-2">
                  {i > 0 ? <span aria-hidden="true">·</span> : null}
                  {note}
                </span>
              ))}
            </span>
          </span>
        </button>

        {/* Meta */}
        <div className="col-start-2 flex items-center gap-4 md:col-start-auto md:block md:text-right">
          <span className="block font-display text-lg text-cream tabular-nums">
            {formatPrice(product.basePriceCents)}
          </span>
          <span className="block text-[0.625rem] tracking-[0.08em] uppercase text-cream/30 md:mt-1">
            {formatVolumeMl(product.volumeMl)}
          </span>
        </div>

        {/* Actions */}
        <div className="col-start-3 row-span-2 flex items-center gap-2 md:col-start-auto md:row-span-1">
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Add ${product.name} to bag`}
            className="inline-flex h-11 w-11 items-center justify-center border border-hairline-dark text-cream transition-all duration-300 hover:border-cream hover:bg-cream hover:text-espresso focus-visible:outline-offset-2"
          >
            {added ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-4 w-4"
              >
                <path strokeLinecap="round" d="M12 5v14M5 12h14" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => openProduct(product)}
            className="hidden h-11 items-center border border-hairline-dark px-4 text-[0.6875rem] tracking-[0.1em] uppercase text-cream-muted transition-all duration-300 hover:border-cream/50 hover:text-ivory focus-visible:outline-offset-2 sm:inline-flex"
          >
            Detail
          </button>
        </div>
      </div>

      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-100 bg-hairline-dark transition-colors duration-500 group-hover:bg-cream/25"
      />
    </li>
  );
}
