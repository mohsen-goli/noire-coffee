import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NOIRÉ — Specialty Coffee Experience",
    template: "%s | NOIRÉ",
  },
  description:
    "An editorial specialty coffee house. Explore single-origin roasts, our bean-to-cup craft, and design your bespoke cup in 3D.",
  openGraph: {
    title: "NOIRÉ — Specialty Coffee Experience",
    description:
      "Explore single-origin roasts, our bean-to-cup craft, and design your bespoke cup in 3D.",
    type: "website",
    siteName: "NOIRÉ",
  },
  twitter: {
    card: "summary_large_image",
    title: "NOIRÉ — Specialty Coffee Experience",
    description:
      "Explore single-origin roasts, our bean-to-cup craft, and design your bespoke cup in 3D.",
  },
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
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
