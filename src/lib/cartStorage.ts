import type { CartItem } from "@/types/cart";

/**
 * Cart persistence is intentionally client-local (localStorage).
 *
 * This is a demo storefront: there is no backend, payment provider, or
 * inventory service. Persisting the bag locally keeps the experience
 * functional and honest — nothing is transmitted anywhere, and no fake
 * checkout endpoint is implied. Swap `readCart`/`writeCart` for real API calls
 * when an ordering service exists.
 */
export const CART_STORAGE_KEY = "noire.cart.v1";
export const CART_STORAGE_VERSION = 1;

interface PersistedCart {
  readonly version: number;
  readonly items: readonly CartItem[];
}

const MAX_PERSISTED_ITEMS = 40;
const MAX_QUANTITY = 99;

function isValidStoredItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<CartItem> & Record<string, unknown>;

  if (
    typeof candidate.cartItemId !== "string" ||
    candidate.cartItemId.length === 0 ||
    typeof candidate.productId !== "string" ||
    typeof candidate.name !== "string" ||
    typeof candidate.imageSrc !== "string" ||
    (candidate.itemType !== "drink" && candidate.itemType !== "bean") ||
    typeof candidate.unitPriceCents !== "number" ||
    !Number.isFinite(candidate.unitPriceCents) ||
    candidate.unitPriceCents < 0 ||
    typeof candidate.quantity !== "number" ||
    !Number.isFinite(candidate.quantity)
  ) {
    return false;
  }

  if (candidate.itemType === "drink") {
    const mods = candidate.modifications as
      | Record<string, unknown>
      | undefined;
    return (
      !!mods &&
      typeof mods.size === "string" &&
      typeof mods.milk === "string" &&
      typeof mods.ice === "string" &&
      typeof mods.sweetness === "number" &&
      Array.isArray(mods.toppings) &&
      Array.isArray(candidate.summaryLines)
    );
  }

  return typeof candidate.metaLine === "string";
}

function sanitizeItems(items: readonly CartItem[]): CartItem[] {
  const sanitized: CartItem[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (!isValidStoredItem(item) || seen.has(item.cartItemId)) {
      continue;
    }

    seen.add(item.cartItemId);
    sanitized.push({
      ...item,
      quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.floor(item.quantity))),
    });

    if (sanitized.length >= MAX_PERSISTED_ITEMS) {
      break;
    }
  }

  return sanitized;
}

export function readCart(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return [];
    }

    const candidate = parsed as Partial<PersistedCart>;
    if (
      candidate.version !== CART_STORAGE_VERSION ||
      !Array.isArray(candidate.items)
    ) {
      return [];
    }

    return sanitizeItems(candidate.items as CartItem[]);
  } catch {
    return [];
  }
}

export function writeCart(items: readonly CartItem[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return;
    }

    const payload: PersistedCart = {
      version: CART_STORAGE_VERSION,
      items: sanitizeItems(items),
    };

    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Quota or privacy-mode failures must never break the storefront.
  }
}
