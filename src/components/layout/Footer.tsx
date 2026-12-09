import Link from "next/link";
import { BackToTop } from "@/components/layout/BackToTop";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { Marquee } from "@/components/ui/Marquee";

const EXPLORE_LINKS = [
  { href: "/#menu", label: "Signature menu" },
  { href: "/#craft", label: "Bean to cup" },
  { href: "/#origins", label: "Coffee origins" },
  { href: "/#studio", label: "NOIRÉ Studio" },
  { href: "/#story", label: "Our story" },
] as const;

const SHOP_LINKS = [
  { href: "/#origins", label: "Whole bean" },
  { href: "/#menu", label: "Coffee & milk" },
  { href: "/#menu", label: "Cold & tonic" },
  { href: "/#story", label: "Visit the roastery" },
] as const;

const SOCIAL_LINKS = [
  { href: "https://www.instagram.com/", label: "Instagram", handle: "@noire.coffee" },
  { href: "https://www.youtube.com/", label: "YouTube", handle: "/noire" },
  { href: "https://www.linkedin.com/", label: "LinkedIn", handle: "/noire-coffee" },
] as const;

const MARQUEE_ITEMS = [
  "Roasted in Frankfurt",
  "Two kilometres from the café",
  "Single origin only",
  "Stoneware, never paper",
  "Fifteen recipes, no syrups",
  "Served at 58 °C",
] as const;

export function Footer() {
  return (
    <footer className="relative bg-espresso-void text-ivory">
      <Marquee
        items={MARQUEE_ITEMS}
        className="font-display text-lg tracking-[0.02em]"
        separator="✳"
      />

      <div className="mx-auto max-w-[1440px] px-[var(--gutter)] pb-10 pt-16 md:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Brand + newsletter */}
          <div className="lg:col-span-5">
            <Link
              href="/#home"
              className="inline-block font-display text-[2.4rem] leading-none tracking-[0.24em] text-ivory transition-colors duration-300 hover:text-cream focus-visible:outline-offset-8"
            >
              NOIRÉ
            </Link>
            <p className="mt-5 max-w-[36ch] text-[0.875rem] leading-[1.75] text-cream-muted">
              An editorial coffee house in Frankfurt am Main. Single-origin lots
              roasted in small batches, served in stoneware, and documented
              properly.
            </p>

            <div className="mt-8">
              <NewsletterForm />
            </div>
          </div>

          {/* Nav columns */}
          <div className="grid grid-cols-2 gap-8 lg:col-span-4">
            <nav aria-labelledby="footer-explore">
              <h2
                id="footer-explore"
                className="text-[0.625rem] font-medium tracking-[0.2em] uppercase text-cream-faint"
              >
                Explore
              </h2>
              <ul className="mt-4 space-y-1">
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-[38px] items-center text-[0.8125rem] tracking-[0.02em] text-cream-muted transition-colors duration-300 hover:text-ivory focus-visible:outline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-labelledby="footer-shop">
              <h2
                id="footer-shop"
                className="text-[0.625rem] font-medium tracking-[0.2em] uppercase text-cream-faint"
              >
                Shop
              </h2>
              <ul className="mt-4 space-y-1">
                {SHOP_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-[38px] items-center text-[0.8125rem] tracking-[0.02em] text-cream-muted transition-colors duration-300 hover:text-ivory focus-visible:outline-offset-4"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Contact + social */}
          <div className="lg:col-span-3">
            <h2 className="text-[0.625rem] font-medium tracking-[0.2em] uppercase text-cream-faint">
              Visit
            </h2>
            <address className="mt-4 not-italic">
              <p className="text-[0.8125rem] leading-relaxed text-cream-muted">
                Fahrgasse 14
                <br />
                60311 Frankfurt am Main
                <br />
                Germany
              </p>
              <p className="mt-4 text-[0.8125rem] leading-relaxed text-cream-muted">
                <a
                  href="mailto:hello@noire.coffee"
                  className="link-underline hover:text-ivory"
                >
                  hello@noire.coffee
                </a>
                <br />
                <a
                  href="tel:+496912345678"
                  className="link-underline hover:text-ivory"
                >
                  +49 69 1234 5678
                </a>
              </p>
            </address>

            <p className="mt-5 text-[0.75rem] leading-relaxed text-cream/40">
              Mon–Fri 07:30–18:00
              <br />
              Sat–Sun 09:00–17:00
            </p>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.label} — ${social.handle} (opens in a new tab)`}
                    className="inline-flex min-h-[36px] items-center text-[0.75rem] tracking-[0.04em] text-cream-muted transition-colors duration-300 hover:text-ivory focus-visible:outline-offset-4"
                  >
                    <span className="link-underline">{social.label}</span>
                    <span aria-hidden="true" className="ml-1.5 text-[0.625rem] text-cream/25">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Baseline */}
        <div className="mt-14 flex flex-col gap-4 border-t border-hairline-dark pt-6 text-[0.6875rem] tracking-[0.02em] text-cream/35 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 NOIRÉ Coffee Roasters. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span>Demo storefront — no orders are processed</span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-cream/15 sm:block" />
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}
