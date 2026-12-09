"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCartActions, useCartState } from "@/context/CartContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const NAV_LINKS = [
  { href: "/#menu", label: "Menu", index: "01" },
  { href: "/#craft", label: "Bean to Cup", index: "02" },
  { href: "/#origins", label: "Origins", index: "03" },
  { href: "/#studio", label: "Studio", index: "04" },
  { href: "/#story", label: "Story", index: "05" },
] as const;

const MOBILE_FOOTER_LINKS = [
  { href: "/#origins", label: "Single-origin shop" },
  { href: "/#menu", label: "Full menu" },
  { href: "/#story", label: "Visit the roastery" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const { totalItems, isOpen, isHydrated } = useCartState();
  const { openCart } = useCartActions();
  const reducedMotion = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
  // The panel is keyed by route: navigating away closes it without an effect.
  const [menuState, setMenuState] = useState<{
    open: boolean;
    pathname: string;
  }>({ open: false, pathname });
  const menuOpen = menuState.open && menuState.pathname === pathname;
  // Continuous values are published as CSS custom properties on the header
  // instead of React state — scrolling must not re-render the tree per frame.
  const headerRef = useRef<HTMLElement>(null);
  const [bagPulse, setBagPulse] = useState(false);

  const previousCountRef = useRef(totalItems);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const setMenuOpen = useCallback(
    (value: boolean | ((prev: boolean) => boolean)) =>
      setMenuState((prev) => ({
        open:
          typeof value === "function"
            ? value(prev.open && prev.pathname === pathname)
            : value,
        pathname,
      })),
    [pathname],
  );
  const panelRef = useRef<HTMLDivElement>(null);

  // Solid state + reading progress
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const header = headerRef.current;

      if (header) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(1, y / max) : 0;
        header.style.setProperty("--scroll-progress", progress.toFixed(4));
        header.style.setProperty("--scroll-y", y.toFixed(0));
      }

      setScrolled(y > 24);
    };

    const onScroll = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Animate the bag counter whenever the item count changes (post-hydration).
  useEffect(() => {
    if (!isHydrated || totalItems === previousCountRef.current) {
      return;
    }

    previousCountRef.current = totalItems;

    if (reducedMotion) {
      return;
    }

    // rAF avoids a synchronous setState inside the effect body.
    const raf = window.requestAnimationFrame(() => setBagPulse(true));
    const timeout = window.setTimeout(() => setBagPulse(false), 700);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
    };
  }, [totalItems, isHydrated, reducedMotion]);


  // Mobile menu: lock scroll, escape to close, trap focus, return focus.
  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimeout = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLElement>("a[href], button:not([disabled])")
        ?.focus();
    }, 60);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }

      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled])',
        ),
      ).filter((el) => el.getClientRects().length > 0);

      if (focusables.length === 0) {
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimeout);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, setMenuOpen]);

  const bagLabel = `Open shopping bag, ${totalItems} ${
    totalItems === 1 ? "item" : "items"
  }`;

  return (
    <>
      <header
        ref={headerRef}
        style={
          {
            "--scroll-progress": 0,
          } as React.CSSProperties
        }
        className={[
          "sticky top-0 z-50 w-full border-b transition-[background-color,border-color,backdrop-filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled || menuOpen
            ? "border-hairline-dark bg-espresso-deep/88 backdrop-blur-xl"
            : "border-transparent bg-espresso-deep/30 backdrop-blur-[2px]",
        ].join(" ")}
      >
        <div className="mx-auto flex h-[var(--header-height)] w-full max-w-[1440px] items-center justify-between gap-4 px-[var(--gutter)] sm:gap-8">
          {/* Wordmark */}
          <Link
            href="/#home"
            aria-label="NOIRÉ — back to top"
            className="group flex shrink-0 items-baseline gap-2 focus-visible:outline-offset-8"
          >
            <span className="font-display text-[1.55rem] leading-none tracking-[0.28em] text-ivory transition-colors duration-300 group-hover:text-cream sm:text-[1.7rem]">
              NOIRÉ
            </span>
            <span className="hidden text-[0.5rem] tracking-[0.3em] uppercase text-cream/40 md:inline">
              Café
            </span>
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group relative inline-flex items-center gap-1.5 px-4 py-2 text-[0.8125rem] tracking-[0.03em] text-cream-muted transition-colors duration-300 hover:text-ivory focus-visible:outline-offset-4"
                  >
                    <span className="font-sans text-[0.5rem] tracking-[0.14em] text-cream/30 tabular-nums transition-colors duration-300 group-hover:text-copper">
                      {link.index}
                    </span>
                    {link.label}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-4 bottom-1 h-px origin-left scale-x-0 bg-cream/50 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/#story"
              className="hidden min-h-[40px] items-center border border-cream/20 px-5 text-[0.75rem] font-medium tracking-[0.08em] uppercase text-cream transition-colors duration-300 hover:border-cream/60 hover:bg-cream/5 hover:text-ivory focus-visible:outline-offset-4 xl:inline-flex"
            >
              Visit us
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              aria-controls="noire-cart-drawer"
              aria-label={bagLabel}
              className="group relative inline-flex min-h-[44px] items-center gap-2.5 border border-cream/20 px-3.5 text-[0.8125rem] tracking-[0.03em] text-cream transition-colors duration-300 hover:border-cream/55 hover:bg-cream/5 hover:text-ivory focus-visible:outline-offset-2"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                className="h-[1.15rem] w-[1.15rem]"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.4 8.2h11.2l.9 10.8a1.6 1.6 0 0 1-1.6 1.75H7.1a1.6 1.6 0 0 1-1.6-1.75L6.4 8.2Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.4 8.2V6.35a2.6 2.6 0 0 1 5.2 0V8.2"
                />
              </svg>
              <span className="hidden sm:inline">Bag</span>
              <span
                aria-hidden="true"
                className={[
                  "inline-flex min-w-[1.35rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums transition-all duration-500",
                  bagPulse
                    ? "scale-110 bg-cream text-espresso"
                    : totalItems > 0
                      ? "bg-cream/15 text-cream"
                      : "bg-transparent text-cream/45",
                ].join(" ")}
              >
                {totalItems}
              </span>
            </button>

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="noire-mobile-menu"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-cream/20 text-cream transition-colors duration-300 hover:border-cream/55 hover:bg-cream/5 focus-visible:outline-offset-2 lg:hidden"
            >
              <span className="relative flex h-4 w-5 flex-col justify-between" aria-hidden="true">
                <span
                  className={[
                    "block h-px w-full bg-current transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    menuOpen ? "translate-y-[7.5px] rotate-45" : "",
                  ].join(" ")}
                />
                <span
                  className={[
                    "block h-px w-full bg-current transition-opacity duration-300",
                    menuOpen ? "opacity-0" : "opacity-100",
                  ].join(" ")}
                />
                <span
                  className={[
                    "block h-px w-full bg-current transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    menuOpen ? "-translate-y-[7.5px] -rotate-45" : "",
                  ].join(" ")}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Reading progress */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-gradient-to-r from-cream/70 via-copper/60 to-transparent transition-opacity duration-500"
          style={{
            transform: "scaleX(var(--scroll-progress, 0))",
            opacity: scrolled ? 1 : 0,
          }}
        />
      </header>

      {/* Mobile / tablet overlay menu */}
      <div
        id="noire-mobile-menu"
        ref={panelRef}
        role={menuOpen ? "dialog" : undefined}
        aria-modal={menuOpen || undefined}
        aria-label="Site navigation"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className={[
          "fixed inset-0 z-40 flex flex-col bg-espresso-deep/97 backdrop-blur-md transition-[opacity,visibility] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden",
          menuOpen ? "visible opacity-100" : "invisible opacity-0",
        ].join(" ")}
        style={{ paddingTop: "var(--header-height)" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_80%_10%,rgba(118,81,58,0.24),transparent_70%)]"
        />

        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-[var(--gutter)] pb-10 pt-10">
          <nav aria-label="Mobile primary">
            <ul className="flex flex-col">
              {NAV_LINKS.map((link, i) => (
                <li key={link.href} className="border-b border-hairline-dark">
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    tabIndex={menuOpen ? 0 : -1}
                    className="group flex items-baseline justify-between gap-4 py-5"
                    style={{
                      transition: `opacity 600ms ${120 + i * 70}ms, transform 600ms ${120 + i * 70}ms cubic-bezier(0.22,1,0.36,1)`,
                      opacity: menuOpen ? 1 : 0,
                      transform: menuOpen ? "translateY(0)" : "translateY(18px)",
                    }}
                  >
                    <span className="font-display text-[2.35rem] leading-none tracking-[-0.01em] text-ivory transition-colors duration-300 group-hover:text-cream">
                      {link.label}
                    </span>
                    <span className="font-sans text-[0.625rem] tracking-[0.2em] text-cream/35 tabular-nums">
                      {link.index}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-10 space-y-8">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="eyebrow text-cream-faint">Roastery</p>
                <p className="mt-2 text-sm leading-relaxed text-cream-muted">
                  Fahrgasse 14
                  <br />
                  60311 Frankfurt am Main
                </p>
              </div>
              <div>
                <p className="eyebrow text-cream-faint">Hours</p>
                <p className="mt-2 text-sm leading-relaxed text-cream-muted">
                  Mon–Fri · 07:30–18:00
                  <br />
                  Sat–Sun · 09:00–17:00
                </p>
              </div>
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {MOBILE_FOOTER_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    tabIndex={menuOpen ? 0 : -1}
                    className="link-underline text-[0.8125rem] tracking-[0.03em] text-cream-muted hover:text-ivory"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
