import { DRINK_CATALOG } from "@/data/menu";
import { BEAN_ORIGINS } from "@/data/origins";
import type {
  BeanOrigin,
  CatalogProduct,
  CoffeeProduct,
  DrinkCategory,
} from "@/types/menu";

export const CATALOG: readonly CatalogProduct[] = [
  ...DRINK_CATALOG,
  ...BEAN_ORIGINS,
];

export const FEATURED_DRINKS: readonly CoffeeProduct[] = DRINK_CATALOG.filter(
  (drink) => drink.featured,
);

export const FEATURED_ORIGINS: readonly BeanOrigin[] = BEAN_ORIGINS.filter(
  (origin) => origin.featured,
);

export const DRINKS_BY_CATEGORY: Readonly<Record<DrinkCategory, readonly CoffeeProduct[]>> =
  {
    espresso: DRINK_CATALOG.filter((drink) => drink.category === "espresso"),
    "signature-milk": DRINK_CATALOG.filter(
      (drink) => drink.category === "signature-milk",
    ),
    "cold-brew": DRINK_CATALOG.filter(
      (drink) => drink.category === "cold-brew",
    ),
  };

export const MENU_RECIPE_COUNT = DRINK_CATALOG.length;

export function findDrinkById(id: string): CoffeeProduct | undefined {
  return DRINK_CATALOG.find((drink) => drink.id === id);
}

export function findOriginById(id: string): BeanOrigin | undefined {
  return BEAN_ORIGINS.find((origin) => origin.id === id);
}

export function findProductById(id: string): CatalogProduct | undefined {
  return findDrinkById(id) ?? findOriginById(id);
}
