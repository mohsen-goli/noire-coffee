"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCartActions, useCartState } from "@/context/CartContext";

const NAV_LINKS = [
  { href: "/#home", label: "Home" },
  { href: "/#menu", label: "Menu" },
  { href: "/#story", label: "Our Story" },
] as const;

export function Navbar() {
  const { totalItems, isOpen } = useCartState();
  const { openCart } = useCartActions();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline-dark bg-espresso/95 text-ivory">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6 md:h-[72px] md:px-10 lg:px-12">
        {/* Zone 1: Wordmark */}
        <Link
          href="/#home"
          onClick={() => setMobileMenuOpen(false)}
          className="shrink-0 whitespace-nowrap font-display text-2xl tracking-[0.14em] text-ivory transition-colors duration-200 hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
        >
          NOIRÉ
        </Link>

        {/* Zone 2: Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="shrink-0 whitespace-nowrap text-sm tracking-[0.04em] text-cream-muted transition-colors duration-200 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Bag Action + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={openCart}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            aria-controls="noire-cart-drawer"
            aria-label={`Open shopping bag, ${totalItems} ${totalItems === 1 ? "item" : "items"}`}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap border border-hairline-dark bg-espresso-deep/60 px-4 py-2 text-sm font-medium tracking-[0.03em] text-cream transition-colors duration-200 hover:border-cream/40 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="h-4 w-4 shrink-0"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.75 7.5h10.5l1.125 11.25a1.125 1.125 0 0 1-1.12 1.25H6.745a1.125 1.125 0 0 1-1.12-1.25L6.75 7.5Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.75 7.5V6a2.25 2.25 0 0 1 4.5 0v1.5"
              />
            </svg>
            <span>Bag</span>
            <span className="tabular-nums text-cream-muted">
              ({totalItems})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="noire-mobile-nav"
            aria-label={
              mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-hairline-dark text-cream transition-colors duration-200 hover:border-cream/40 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream md:hidden"
          >
            {mobileMenuOpen ? (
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
            ) : (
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
                  d="M3.75 7.5h16.5M3.75 12h16.5M3.75 16.5h16.5"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <nav
          id="noire-mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-hairline-dark bg-espresso-deep px-6 py-4 md:hidden"
        >
          <ul className="flex flex-col divide-y divide-hairline-dark">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center text-base tracking-[0.03em] text-cream transition-colors duration-200 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
