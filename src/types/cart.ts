import type {
  DrinkModifications,
  ModificationValidationIssue,
} from "@/types/customizer";
import type { BeanOrigin, CoffeeProduct } from "@/types/menu";

export type CurrencyCode = "USD" | "EUR" | "GBP";

export interface DrinkCartItem {
  readonly itemType: "drink";
  /** Deterministic ID combining productId and normalized sorted modifications. */
  readonly cartItemId: string;
  readonly productId: string;
  readonly name: string;
  readonly modifications: DrinkModifications;
  readonly summaryLines: readonly string[];
  /** Display snapshot in integer cents; checkout totals must be recalculated server-side. */
  readonly unitPriceCents: number;
  /** Enforced as a positive integer (>= 1) at the cart action and reducer boundary. */
  readonly quantity: number;
  readonly imageSrc: string;
}

export interface BeanCartItem {
  readonly itemType: "bean";
  readonly cartItemId: string;
  readonly productId: string;
  readonly name: string;
  readonly metaLine: string;
  /** Display snapshot in integer cents; checkout totals must be recalculated server-side. */
  readonly unitPriceCents: number;
  /** Enforced as a positive integer (>= 1) at the cart action and reducer boundary. */
  readonly quantity: number;
  readonly imageSrc: string;
}

export type CartItem = DrinkCartItem | BeanCartItem;

export interface CartState {
  readonly items: readonly CartItem[];
  readonly isOpen: boolean;
  /** False until persisted state has been read on the client. */
  readonly isHydrated: boolean;
}

export type CartAction =
  | { readonly type: "ADD_ITEM"; readonly payload: CartItem }
  | {
      readonly type: "UPDATE_QUANTITY";
      readonly payload: {
        readonly cartItemId: string;
        readonly quantity: number;
      };
    }
  | {
      readonly type: "REMOVE_ITEM";
      readonly payload: { readonly cartItemId: string };
    }
  | { readonly type: "CLEAR_CART" }
  | {
      readonly type: "HYDRATE";
      readonly payload: { readonly items: readonly CartItem[] };
    }
  | { readonly type: "SET_CART_OPEN"; readonly payload: boolean }
  | { readonly type: "TOGGLE_CART" };

export interface CartStateContextValue {
  readonly items: readonly CartItem[];
  readonly isOpen: boolean;
  readonly isHydrated: boolean;
  readonly totalItems: number;
  readonly subtotalCents: number;
}

export interface AddDrinkResult {
  readonly accepted: boolean;
  readonly reason?: "PRODUCT_UNAVAILABLE" | "INVALID_MODIFICATIONS";
  readonly issues: readonly ModificationValidationIssue[];
}

export interface CartActionsContextValue {
  readonly addDrink: (
    product: CoffeeProduct,
    modifications?: Partial<DrinkModifications>,
    quantity?: number,
  ) => AddDrinkResult;
  readonly addBean: (product: BeanOrigin, quantity?: number) => boolean;
  readonly updateQuantity: (cartItemId: string, quantity: number) => void;
  readonly removeItem: (cartItemId: string) => void;
  readonly clearCart: () => void;
  readonly openCart: () => void;
  readonly closeCart: () => void;
  readonly toggleCart: () => void;
}
