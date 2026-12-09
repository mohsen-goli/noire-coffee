import type {
  AllowedDrinkModifications,
  CoffeeBaseId,
  DrinkModifications,
} from "@/types/customizer";

export type MenuCategory =
  | "espresso"
  | "signature-milk"
  | "cold-brew"
  | "beans";

export type DrinkCategory = Exclude<MenuCategory, "beans">;

export type RoastLevel = "light" | "medium" | "medium-dark" | "dark";

export type ProcessMethod = "washed" | "natural" | "honey" | "anaerobic";

export type BeanWeightGrams = 250 | 500 | 1000;

export type TastingNote =
  | "Dark Cacao"
  | "Cocoa Nib"
  | "Roasted Hazelnut"
  | "Toasted Almond"
  | "Caramel"
  | "Brown Sugar"
  | "Molasses"
  | "Honeycomb"
  | "Vanilla Bean"
  | "Bergamot"
  | "Jasmine"
  | "White Peach"
  | "Wild Berry"
  | "Blackcurrant"
  | "Cranberry"
  | "Blood Orange"
  | "Orange Blossom"
  | "Black Tea"
  | "Dried Fig"
  | "Cardamom"
  | "Smoked Cedar";

/** Four-axis taste signature used by the editorial "flavour compass". */
export interface FlavourProfile {
  /** 0–5 scale. */
  readonly body: number;
  /** 0–5 scale. */
  readonly acidity: number;
  /** 0–5 scale. */
  readonly sweetness: number;
  /** 0–5 scale. */
  readonly aroma: number;
}

export interface CoffeeProduct {
  readonly kind: "drink";
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly subtitle: string;
  readonly category: DrinkCategory;
  readonly coffeeBaseStyle: CoffeeBaseId;
  readonly description: string;
  readonly tastingNotes: readonly [TastingNote, ...TastingNote[]];
  readonly profile: FlavourProfile;
  readonly volumeMl: number;
  readonly caffeineMg: number;
  readonly basePriceCents: number;
  readonly defaultRecipe: DrinkModifications;
  readonly allowedModifications: AllowedDrinkModifications;
  readonly imageSrc: string;
  readonly imageAlt: string;
  /** Editorial accent used for hairlines, numerals and hover states. */
  readonly accentHex: string;
  readonly featured: boolean;
  readonly available: boolean;
}

export interface BeanOrigin {
  readonly kind: "bean";
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly subtitle: string;
  readonly category: "beans";
  readonly originCountry: string;
  readonly region: string;
  readonly producer: string;
  readonly varietal: string;
  readonly harvestYear: string;
  readonly altitudeMeters: number;
  readonly roastLevel: RoastLevel;
  readonly processMethod: ProcessMethod;
  readonly description: string;
  readonly story: string;
  readonly tastingNotes: readonly [TastingNote, ...TastingNote[]];
  readonly profile: FlavourProfile;
  readonly weightGrams: BeanWeightGrams;
  readonly priceCents: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly accentHex: string;
  readonly featured: boolean;
  readonly available: boolean;
}

export type CatalogProduct = CoffeeProduct | BeanOrigin;

export function isBeanOrigin(product: CatalogProduct): product is BeanOrigin {
  return product.kind === "bean";
}

export function isCoffeeProduct(product: CatalogProduct): product is CoffeeProduct {
  return product.kind === "drink";
}
