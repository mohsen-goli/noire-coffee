import type { CurrencyCode } from "@/types/cart";
import type { BeanWeightGrams } from "@/types/menu";

/**
 * NOIRÉ roasts and trades in Frankfurt am Main, so every price is quoted in
 * euro. The locale is en-IE so the symbol leads ("€4.50") in both server and
 * client renders, keeping hydration byte-identical.
 */
export const DEFAULT_CURRENCY: CurrencyCode = "EUR";

const CURRENCY_LOCALE_MAP: Record<CurrencyCode, string> = {
  USD: "en-US",
  EUR: "en-IE",
  GBP: "en-GB",
};

const formatterCache = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currency: CurrencyCode): Intl.NumberFormat {
  const locale = CURRENCY_LOCALE_MAP[currency];
  const cacheKey = `${locale}:${currency}`;

  const cached = formatterCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  formatterCache.set(cacheKey, formatter);
  return formatter;
}

/**
 * Formats integer cents into a localized currency string for UI display.
 * All arithmetic remains in integer cents until this boundary.
 */
export function formatPrice(
  cents: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  return getCurrencyFormatter(currency).format(safeCents / 100);
}

/**
 * Formats customizer option adjustments (e.g. "+€1.00", "-€0.50", "Included").
 */
export function formatPriceDelta(
  deltaCents: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): string {
  const safeDelta = Number.isFinite(deltaCents) ? Math.round(deltaCents) : 0;

  if (safeDelta === 0) {
    return "Included";
  }

  const sign = safeDelta > 0 ? "+" : "-";
  return `${sign}${formatPrice(Math.abs(safeDelta), currency)}`;
}

export function formatVolumeMl(volumeMl: number): string {
  const safeVolume = Number.isFinite(volumeMl) ? Math.round(volumeMl) : 0;
  return `${safeVolume} ml`;
}

export function formatWeightGrams(weightGrams: BeanWeightGrams): string {
  if (weightGrams >= 1000) {
    return `${weightGrams / 1000} kg`;
  }
  return `${weightGrams} g`;
}
