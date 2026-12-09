import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CartProvider } from "@/context/CartContext";
import "./globals.css";

/**
 * Fonts are self-hosted (variable woff2, latin subset) so the experience is
 * fully offline-capable, has zero third-party requests, and never blocks on a
 * Google Fonts round-trip during build or first paint.
 */
const cormorant = localFont({
  src: [
    {
      path: "../fonts/CormorantGaramond-Variable.woff2",
      weight: "300 700",
      style: "normal",
    },
    {
      path: "../fonts/CormorantGaramond-VariableItalic.woff2",
      weight: "300 700",
      style: "italic",
    },
  ],
  variable: "--font-cormorant",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const jakarta = localFont({
  src: [
    {
      path: "../fonts/PlusJakartaSans-Variable.woff2",
      weight: "200 800",
      style: "normal",
    },
  ],
  variable: "--font-jakarta",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

const SITE_DESCRIPTION =
  "NOIRÉ is a specialty coffee house in chiaroscuro — single-origin lots, a 3D coffee studio, and a bean-to-cup ritual told in six movements.";

export const metadata: Metadata = {
  metadataBase: new URL("https://noire.coffee"),
  title: {
    default: "NOIRÉ — Specialty Coffee, Told in Chiaroscuro",
    template: "%s | NOIRÉ",
  },
  description: SITE_DESCRIPTION,
  applicationName: "NOIRÉ",
  keywords: [
    "specialty coffee",
    "single origin espresso",
    "coffee house",
    "3D coffee experience",
    "bean to cup",
  ],
  authors: [{ name: "NOIRÉ" }],
  openGraph: {
    title: "NOIRÉ — Specialty Coffee, Told in Chiaroscuro",
    description: SITE_DESCRIPTION,
    type: "website",
    siteName: "NOIRÉ",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "NOIRÉ — Specialty Coffee, Told in Chiaroscuro",
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#160d09",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} antialiased`}
    >
      <body className="flex min-h-screen flex-col bg-espresso-deep">
        <CartProvider>
          <SmoothScroll />
          <div aria-hidden="true" className="grain" />
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:bg-cream focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:tracking-[0.04em] focus:text-espresso"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
