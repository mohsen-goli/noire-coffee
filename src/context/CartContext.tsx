"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { readCart, writeCart } from "@/lib/cartStorage";
import {
  createBeanCartItem,
  createDrinkCartItem,
  normalizePositiveQuantity,
} from "@/lib/pricing";
import type {
  AddDrinkResult,
  CartAction,
  CartActionsContextValue,
  CartItem,
  CartState,
  CartStateContextValue,
} from "@/types/cart";
import type { DrinkModifications } from "@/types/customizer";
import type { BeanOrigin, CoffeeProduct } from "@/types/menu";

const INITIAL_CART_STATE: CartState = {
  items: [],
  isOpen: false,
  isHydrated: false,
};

function isValidCartItemPayload(item: CartItem | undefined): item is CartItem {
  if (!item || typeof item.cartItemId !== "string" || !item.cartItemId) {
    return false;
  }
  if (!Number.isFinite(item.unitPriceCents) || item.unitPriceCents < 0) {
    return false;
  }
  if (!Number.isFinite(item.quantity) || Math.floor(item.quantity) < 1) {
    return false;
  }
  return true;
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      if (!isValidCartItemPayload(action.payload)) {
        return state;
      }

      const safeQuantity = normalizePositiveQuantity(action.payload.quantity);
      const existingIndex = state.items.findIndex(
        (item) => item.cartItemId === action.payload.cartItemId,
      );

      if (existingIndex === -1) {
        return {
          ...state,
          items: [
            ...state.items,
            {
              ...action.payload,
              quantity: safeQuantity,
            },
          ],
        };
      }

      return {
        ...state,
        items: state.items.map((item, index) =>
          index === existingIndex
            ? { ...item, quantity: item.quantity + safeQuantity }
            : item,
        ),
      };
    }

    case "UPDATE_QUANTITY": {
      const cartItemId = action.payload?.cartItemId;
      const rawQuantity = action.payload?.quantity;

      // Ignore malformed IDs or non-finite numbers (NaN / Infinity) safely
      if (
        typeof cartItemId !== "string" ||
        !cartItemId ||
        !Number.isFinite(rawQuantity)
      ) {
        return state;
      }

      const targetExists = state.items.some(
        (item) => item.cartItemId === cartItemId,
      );
      if (!targetExists) {
        return state;
      }

      const nextQuantity = Math.floor(rawQuantity);
      if (nextQuantity <= 0) {
        return {
          ...state,
          items: state.items.filter((item) => item.cartItemId !== cartItemId),
        };
      }

      return {
        ...state,
        items: state.items.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: nextQuantity }
            : item,
        ),
      };
    }

    case "REMOVE_ITEM": {
      const cartItemId = action.payload?.cartItemId;
      if (typeof cartItemId !== "string" || !cartItemId) {
        return state;
      }

      const nextItems = state.items.filter(
        (item) => item.cartItemId !== cartItemId,
      );
      if (nextItems.length === state.items.length) {
        return state;
      }

      return {
        ...state,
        items: nextItems,
      };
    }

    case "CLEAR_CART": {
      if (state.items.length === 0) {
        return state;
      }
      return {
        ...state,
        items: [],
      };
    }

    case "HYDRATE": {
      const incoming = Array.isArray(action.payload?.items)
        ? action.payload.items
        : [];

      return {
        ...state,
        items: incoming,
        isHydrated: true,
      };
    }

    case "SET_CART_OPEN": {
      if (
        typeof action.payload !== "boolean" ||
        state.isOpen === action.payload
      ) {
        return state;
      }
      return {
        ...state,
        isOpen: action.payload,
      };
    }

    case "TOGGLE_CART": {
      return {
        ...state,
        isOpen: !state.isOpen,
      };
    }

    default: {
      return state;
    }
  }
}

const CartStateContext = createContext<CartStateContextValue | null>(null);
const CartActionsContext = createContext<CartActionsContextValue | null>(null);

export function CartProvider({ children }: { readonly children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, INITIAL_CART_STATE);
  const hasHydratedRef = useRef(false);

  // Restore the bag from local storage exactly once, after mount, so the
  // server-rendered markup (empty bag) always matches the first client paint.
  useEffect(() => {
    if (hasHydratedRef.current) {
      return;
    }
    hasHydratedRef.current = true;

    const storedItems = readCart();
    dispatch({ type: "HYDRATE", payload: { items: storedItems } });
  }, []);

  // Persist on every committed change once hydration has completed.
  useEffect(() => {
    if (!state.isHydrated) {
      return;
    }
    writeCart(state.items);
  }, [state.items, state.isHydrated]);

  const addDrink = useCallback(
    (
      product: CoffeeProduct,
      modifications?: Partial<DrinkModifications>,
      quantity = 1,
    ): AddDrinkResult => {
      const result = createDrinkCartItem(product, modifications, quantity);

      if (!result.accepted) {
        return {
          accepted: false,
          reason: result.reason,
          issues: result.issues,
        };
      }

      dispatch({ type: "ADD_ITEM", payload: result.item });
      return {
        accepted: true,
        issues: [],
      };
    },
    [],
  );

  const addBean = useCallback((product: BeanOrigin, quantity = 1): boolean => {
    const item = createBeanCartItem(product, quantity);
    if (!item) {
      return false;
    }

    dispatch({ type: "ADD_ITEM", payload: item });
    return true;
  }, []);

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    dispatch({
      type: "UPDATE_QUANTITY",
      payload: { cartItemId, quantity },
    });
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    dispatch({
      type: "REMOVE_ITEM",
      payload: { cartItemId },
    });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const openCart = useCallback(() => {
    dispatch({ type: "SET_CART_OPEN", payload: true });
  }, []);

  const closeCart = useCallback(() => {
    dispatch({ type: "SET_CART_OPEN", payload: false });
  }, []);

  const toggleCart = useCallback(() => {
    dispatch({ type: "TOGGLE_CART" });
  }, []);

  const stateValue = useMemo<CartStateContextValue>(() => {
    let totalItems = 0;
    let subtotalCents = 0;

    for (const item of state.items) {
      totalItems += item.quantity;
      subtotalCents += item.unitPriceCents * item.quantity;
    }

    return {
      items: state.items,
      isOpen: state.isOpen,
      isHydrated: state.isHydrated,
      totalItems,
      subtotalCents,
    };
  }, [state.items, state.isOpen, state.isHydrated]);

  const actionsValue = useMemo<CartActionsContextValue>(
    () => ({
      addDrink,
      addBean,
      updateQuantity,
      removeItem,
      clearCart,
      openCart,
      closeCart,
      toggleCart,
    }),
    [
      addDrink,
      addBean,
      updateQuantity,
      removeItem,
      clearCart,
      openCart,
      closeCart,
      toggleCart,
    ],
  );

  return (
    <CartActionsContext.Provider value={actionsValue}>
      <CartStateContext.Provider value={stateValue}>
        {children}
      </CartStateContext.Provider>
    </CartActionsContext.Provider>
  );
}

export function useCartState(): CartStateContextValue {
  const context = useContext(CartStateContext);
  if (!context) {
    throw new Error("useCartState must be used inside a CartProvider.");
  }
  return context;
}

export function useCartActions(): CartActionsContextValue {
  const context = useContext(CartActionsContext);
  if (!context) {
    throw new Error("useCartActions must be used inside a CartProvider.");
  }
  return context;
}
