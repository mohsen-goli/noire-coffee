"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { CoffeeProduct } from "@/types/menu";

interface MenuContextValue {
  readonly openProduct: (product: CoffeeProduct) => void;
  readonly closeProduct: () => void;
  readonly selected: CoffeeProduct | null;
}

const MenuContext = createContext<MenuContextValue | null>(null);

/**
 * Shares a single product-detail dialog across the menu and the 3D studio.
 * The dialog instance lives here so opening a drink never remounts the row
 * that triggered it.
 */
export function MenuProvider({ children }: { readonly children: React.ReactNode }) {
  const [selected, setSelected] = useState<CoffeeProduct | null>(null);

  const openProduct = useCallback((product: CoffeeProduct) => {
    setSelected(product);
  }, []);

  const closeProduct = useCallback(() => {
    setSelected(null);
  }, []);

  const value = useMemo<MenuContextValue>(
    () => ({ openProduct, closeProduct, selected }),
    [openProduct, closeProduct, selected],
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function useMenu(): MenuContextValue {
  const context = useContext(MenuContext);
  if (!context) {
    throw new Error("useMenu must be used inside a MenuProvider.");
  }
  return context;
}
