
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCartActions, useCartState } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";

function CartItemThumbnail({
  src,
  alt,
}: {
  readonly src: string;
  readonly alt: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div className="relative h-20 w-16 shrink-0 overflow-hidden border border-hairline-dark bg-espresso">
      {showImage ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="64px"
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center font-display text-lg tracking-[0.12em] text-cream-muted"
        >
          N
        </div>
      )}
    </div>
  );
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isElementVisible(element: HTMLElement): boolean {
  if (
    element.hasAttribute("disabled") ||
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
  const { items, isOpen, totalItems, subtotalCents } = useCartState();

  const {
    updateQuantity,
    removeItem,
    clearCart,
    closeCart,
  } = useCartActions();

  const dialogRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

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

    // Prevent interaction with background elements.
    const lockedElements: HTMLElement[] = [];
    const dialogNode = dialogRef.current;

    for (const child of Array.from(document.body.children)) {
      if (
        child instanceof HTMLElement &&
        child !== dialogNode &&
        !child.inert
      ) {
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

      if (
        !(active instanceof Node) ||
        !panelRef.current.contains(active)
      ) {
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

      if (
        event.target instanceof Node &&
        panel.contains(event.target)
      ) {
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

      // Restore background interaction before restoring focus.
      for (const element of lockedElements) {
        element.inert = false;
      }

      previousFocusRef.current?.focus();
    };
  }, [isOpen, closeCart]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={dialogRef}
      id="noire-cart-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={closeCart}
        className="fixed inset-0 bg-espresso-deep/80"
      />

      {/* Drawer Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline-dark bg-espresso-deep text-ivory shadow-2xl outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline-dark px-6 py-5">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-2xl tracking-[0.04em] text-cream"
            >
              Your Tasting Bag
            </h2>

            <p className="mt-0.5 text-xs tracking-[0.02em] text-cream-muted tabular-nums">
              {totalItems} {totalItems === 1 ? "item" : "items"} selected
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Close tasting bag"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-hairline-dark text-cream transition-colors duration-200 hover:border-cream/40 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Item List or Empty State */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-2xl text-cream">
                Your bag is currently empty
              </p>

              <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-cream-muted">
                Explore our single-origin profiles or tailor a signature drink
                to begin your order.
              </p>

              <Link
                href="/#menu"
                onClick={closeCart}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center border border-cream/30 bg-espresso px-6 py-2.5 text-sm font-medium tracking-[0.03em] text-ivory transition-colors duration-200 hover:border-cream hover:bg-mocha focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Explore Menu
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-hairline-dark">
              {items.map((item) => {
                const lineTotalCents =
                  item.unitPriceCents * item.quantity;

                return (
                  <li
                    key={item.cartItemId}
                    className="py-5 first:pt-0 last:pb-0"
                  >
                    <div className="flex gap-4">
                      <CartItemThumbnail
                        src={item.imageSrc}
                        alt={item.name}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-xl leading-snug text-cream">
                            {item.name}
                          </h3>

                          <span className="shrink-0 text-sm font-medium text-ivory tabular-nums">
                            {formatPrice(lineTotalCents)}
                          </span>
                        </div>

                        {item.itemType === "drink" ? (
                          <div className="mt-1.5 space-y-0.5 text-xs leading-relaxed tracking-[0.01em] text-cream-muted">
                            {item.summaryLines.map((line) => (
                              <p key={line}>{line}</p>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-xs leading-relaxed tracking-[0.01em] text-cream-muted">
                            {item.metaLine}
                          </p>
                        )}

                        {item.quantity > 1 ? (
                          <p className="mt-1 text-xs text-cream-muted tabular-nums">
                            {formatPrice(item.unitPriceCents)} each
                          </p>
                        ) : null}

                        <div className="mt-4 flex items-center justify-between gap-4">
                          {/* Quantity Stepper */}
                          <div
                            className="inline-flex items-center border border-hairline-dark"
                            role="group"
                            aria-label={`Quantity controls for ${item.name}`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.cartItemId,
                                  item.quantity - 1,
                                )
                              }
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center text-cream transition-colors duration-200 hover:bg-espresso hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-cream"
                            >
                              −
                            </button>

                            <span className="min-w-[2.25rem] text-center text-sm text-ivory tabular-nums">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.cartItemId,
                                  item.quantity + 1,
                                )
                              }
                              aria-label={`Increase quantity of ${item.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center text-cream transition-colors duration-200 hover:bg-espresso hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-cream"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.cartItemId)}
                            aria-label={`Remove ${item.name} from bag`}
                            className="min-h-[40px] px-2 text-xs tracking-[0.02em] text-cream-muted underline-offset-4 transition-colors duration-200 hover:text-ivory hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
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
            <div className="flex items-center justify-between">
              <span className="text-sm tracking-[0.02em] text-cream-muted">
                Estimated Subtotal
              </span>

              <span className="text-lg font-medium text-ivory tabular-nums">
                {formatPrice(subtotalCents)}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="min-h-[44px] w-full cursor-not-allowed border border-hairline-dark bg-mocha/50 px-5 py-3 text-sm font-medium tracking-[0.03em] text-ivory/75"
              >
                Checkout — Coming Soon
              </button>

              <div className="flex items-center justify-between gap-4">
                <p className="text-xs text-cream-muted">
                  Online ordering opens in a later phase.
                </p>

                <button
                  type="button"
                  onClick={clearCart}
                  className="min-h-[40px] shrink-0 text-xs tracking-[0.02em] text-cream-muted underline-offset-4 transition-colors duration-200 hover:text-ivory hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
                >
                  Clear Bag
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
