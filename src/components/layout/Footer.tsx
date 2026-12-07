import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/#home", label: "Home" },
  { href: "/#menu", label: "Menu" },
  { href: "/#story", label: "Our Story" },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-hairline-dark bg-espresso-deep text-ivory">
      <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-10 md:py-24 lg:px-12">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-6">
            <Link
              href="/#home"
              className="inline-block font-display text-3xl tracking-[0.14em] text-cream transition-colors duration-200 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
            >
              NOIRÉ
            </Link>
            <p className="mt-4 max-w-[42ch] text-sm leading-relaxed tracking-[0.01em] text-cream-muted">
              An editorial specialty coffee house dedicated to clarity, quiet
              craft, and considered espresso ritual.
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-cream">
              Explore
            </h2>
            <ul className="mt-4 space-y-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[40px] items-center text-sm tracking-[0.02em] text-cream-muted transition-colors duration-200 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Philosophy Column */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-cream">
              Craft &amp; Ritual
            </h2>
            <p className="mt-4 text-sm leading-relaxed tracking-[0.01em] text-cream-muted">
              Curated coffee recipes and single-origin profiles shaped around
              balance, warmth, and detail.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-hairline-dark pt-8 text-xs tracking-[0.02em] text-cream-muted sm:flex-row sm:items-center">
          <p>&copy; 2026 NOIRÉ. All rights reserved.</p>
          <p>Espresso &middot; Ivory &middot; Craft</p>
        </div>
      </div>
    </footer>
  );
}
