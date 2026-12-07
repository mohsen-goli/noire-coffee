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
  | "Roasted Hazelnut"
  | "Caramel"
  | "Molasses"
  | "Bergamot"
  | "Jasmine"
  | "White Peach"
  | "Wild Berry"
  | "Toasted Almond"
  | "Vanilla Bean"
  | "Cardamom"
  | "Blood Orange"
  | "Brown Sugar"
  | "Smoked Cedar";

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
  readonly volumeMl: number;
  readonly caffeineMg: number;
  readonly basePriceCents: number;
  readonly defaultRecipe: DrinkModifications;
  readonly allowedModifications: AllowedDrinkModifications;
  readonly imageSrc: string;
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
  readonly altitudeMeters: number;
  readonly roastLevel: RoastLevel;
  readonly processMethod: ProcessMethod;
  readonly description: string;
  readonly tastingNotes: readonly [TastingNote, ...TastingNote[]];
  readonly weightGrams: BeanWeightGrams;
  readonly priceCents: number;
  readonly imageSrc: string;
  readonly featured: boolean;
  readonly available: boolean;
}

export type CatalogProduct = CoffeeProduct | BeanOrigin;
