"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCartActions, useCartState } from "@/context/CartContext";
import { useIsClient } from "@/hooks/useIsClient";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { formatPrice } from "@/lib/format";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isElementVisible(element: HTMLElement): boolean {
  if (
    element.hasAttribute("hidden") ||
    element.closest("[hidden], [aria-hidden='true'], [inert]") !== null
  ) {
    return false;
  }

  const style = window.getComputedStyle(element);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.visibility === "collapse"
  ) {
    return false;
  }

  return element.getClientRects().length > 0;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(isElementVisible);
}

export function CartDrawer() {
  const { items, isOpen, totalItems, subtotalCents, isHydrated } = useCartState();
  const { updateQuantity, removeItem, clearCart, closeCart } = useCartActions();

  const dialogRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isClient = useIsClient();
  // Keep the portal mounted for the length of the exit transition.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // rAF keeps the "open" commit out of the effect's synchronous path.
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const timeout = window.setTimeout(() => setVisible(false), 320);
    return () => window.clearTimeout(timeout);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Prevent interaction with background elements without breaking the portal.
    const lockedElements: HTMLElement[] = [];
    const dialogNode = dialogRef.current;

    for (const child of Array.from(document.body.children)) {
      if (child instanceof HTMLElement && child !== dialogNode && !child.inert) {
        child.inert = true;
        lockedElements.push(child);
      }
    }

    const rafId = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      const focusable = getFocusableElements(panel);
      (closeButtonRef.current ?? focusable[0] ?? panel).focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCart();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }

      const focusable = getFocusableElements(panelRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!(active instanceof Node) || !panelRef.current.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handleFocusIn(event: FocusEvent) {
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      if (event.target instanceof Node && panel.contains(event.target)) {
        return;
      }
      const focusable = getFocusableElements(panel);
      (focusable[0] ?? closeButtonRef.current ?? panel).focus();
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn, true);
      document.body.style.overflow = previousOverflow;

      for (const element of lockedElements) {
        element.inert = false;
      }

      previousFocusRef.current?.focus();
    };
  }, [isOpen, closeCart]);

  if (!isClient || (!isOpen && !visible)) {
    return null;
  }

  return createPortal(
    <div
      ref={dialogRef}
      id="noire-cart-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-[95] flex justify-end"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close the bag"
        onClick={closeCart}
        className={[
          "absolute inset-0 cursor-default bg-espresso-void/80 backdrop-blur-[2px] transition-opacity duration-300",
          isOpen ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={[
          "relative z-10 flex h-full w-full max-w-[30rem] flex-col border-l border-hairline-dark bg-espresso-deep text-ivory shadow-[-40px_0_120px_-30px_rgba(0,0,0,0.85)] outline-none transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          isOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-hairline-dark px-6 py-5">
          <div>
            <p className="eyebrow text-copper">Your selection</p>
            <h2
              id="cart-drawer-title"
              className="mt-2 font-display text-[1.8rem] leading-none tracking-[0.01em] text-ivory"
            >
              The Tasting Bag
            </h2>
            <p className="mt-2 text-[0.6875rem] tracking-[0.04em] text-cream-faint tabular-nums">
              {isHydrated
                ? `${totalItems} ${totalItems === 1 ? "item" : "items"} · ${
                    items.length
                  } ${items.length === 1 ? "line" : "lines"}`
                : "Restoring your bag…"}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Close the bag"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-hairline-dark text-cream transition-colors duration-300 hover:border-cream/50 hover:text-ivory focus-visible:outline-offset-2"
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

        {/* Items */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div
                aria-hidden="true"
                className="relative mb-6 h-24 w-24"
              >
                <div className="absolute inset-0 rounded-full border border-cream/10" />
                <div className="absolute inset-4 rounded-full border border-cream/15" />
                <div className="absolute inset-8 rounded-full bg-[radial-gradient(circle_at_50%_35%,#5c3a24,#1b100b)]" />
              </div>
              <p className="font-display text-2xl text-cream">
                Nothing in the bag yet
              </p>
              <p className="mt-2 max-w-[30ch] text-[0.8125rem] leading-relaxed text-cream-muted">
                Open the menu for the fifteen house recipes, or pick a
                single-origin bag to brew at home.
              </p>
              <Link
                href="/#menu"
                onClick={closeCart}
                className="mt-6 inline-flex min-h-[48px] items-center justify-center border border-cream/30 px-6 text-[0.8125rem] font-medium tracking-[0.05em] text-ivory transition-colors duration-300 hover:border-cream hover:bg-cream hover:text-espresso focus-visible:outline-offset-2"
              >
                Explore the menu
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-hairline-dark">
              {items.map((item) => {
                const lineTotalCents = item.unitPriceCents * item.quantity;

                return (
                  <li key={item.cartItemId} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex gap-4">
                      <div className="h-[5.5rem] w-[4.5rem] shrink-0 overflow-hidden border border-hairline-dark">
                        <MediaFrame
                          src={item.imageSrc}
                          alt=""
                          sizes="72px"
                          className="h-full w-full"
                          monogram="N"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-[1.2rem] leading-tight text-ivory">
                            {item.name}
                          </h3>
                          <span className="shrink-0 text-[0.8125rem] font-medium text-cream tabular-nums">
                            {formatPrice(lineTotalCents)}
                          </span>
                        </div>

                        {item.itemType === "drink" ? (
                          <div className="mt-1.5 space-y-0.5">
                            {item.summaryLines.map((line) => (
                              <p
                                key={line}
                                className="text-[0.6875rem] leading-relaxed tracking-[0.01em] text-cream-faint"
                              >
                                {line}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-[0.6875rem] leading-relaxed tracking-[0.01em] text-cream-faint">
                            {item.metaLine}
                          </p>
                        )}

                        {item.quantity > 1 ? (
                          <p className="mt-1 text-[0.6875rem] text-cream/35 tabular-nums">
                            {formatPrice(item.unitPriceCents)} each
                          </p>
                        ) : null}

                        <div className="mt-3.5 flex items-center justify-between gap-3">
                          <div
                            className="inline-flex items-center border border-hairline-dark"
                            role="group"
                            aria-label={`Quantity for ${item.name}`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.cartItemId, item.quantity - 1)
                              }
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center text-cream transition-colors duration-200 hover:bg-cream/5 hover:text-ivory focus-visible:outline-offset-[-2px]"
                            >
                              −
                            </button>
                            <span className="min-w-8 text-center text-[0.8125rem] text-ivory tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.cartItemId, item.quantity + 1)
                              }
                              aria-label={`Increase quantity of ${item.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center text-cream transition-colors duration-200 hover:bg-cream/5 hover:text-ivory focus-visible:outline-offset-[-2px]"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.cartItemId)}
                            aria-label={`Remove ${item.name} from bag`}
                            className="min-h-[36px] px-1 text-[0.625rem] tracking-[0.1em] uppercase text-cream/40 underline-offset-4 transition-colors duration-200 hover:text-ivory hover:underline focus-visible:outline-offset-2"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 ? (
          <div className="border-t border-hairline-dark bg-espresso px-6 py-5">
            <dl className="space-y-2">
              <div className="flex items-center justify-between text-[0.8125rem]">
                <dt className="text-cream-muted">Subtotal</dt>
                <dd className="text-ivory tabular-nums">
                  {formatPrice(subtotalCents)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-[0.8125rem]">
                <dt className="text-cream-muted">Shipping</dt>
                <dd className="text-cream/45">Calculated at checkout</dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between border-t border-hairline-dark pt-3">
                <dt className="eyebrow text-cream-faint">Estimated total</dt>
                <dd className="font-display text-2xl text-ivory tabular-nums">
                  {formatPrice(subtotalCents)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Checkout is not part of this demo build"
                className="min-h-[52px] w-full cursor-not-allowed border border-hairline-dark bg-mocha/35 px-5 text-[0.8125rem] font-medium tracking-[0.05em] text-ivory/65"
              >
                Checkout — not available in this demo
              </button>

              <div className="flex items-start justify-between gap-4">
                <p className="max-w-[24ch] text-[0.625rem] leading-relaxed text-cream/30">
                  This is a demonstration storefront. No payment is taken and no
                  order is transmitted; the bag persists locally in your browser.
                </p>

                <button
                  type="button"
                  onClick={clearCart}
                  className="min-h-[36px] shrink-0 text-[0.625rem] tracking-[0.1em] uppercase text-cream/40 underline-offset-4 transition-colors duration-200 hover:text-ivory hover:underline focus-visible:outline-offset-2"
                >
                  Clear bag
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
