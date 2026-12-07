export type CoffeeBaseId =
  | "single-espresso"
  | "double-espresso"
  | "ristretto"
  | "cold-brew"
  | "decaf-espresso";

export type MilkTypeId = "none" | "whole" | "oat" | "almond" | "coconut";

export type CupSizeId = "piccolo" | "regular" | "grande";

export type SweetnessLevel = 0 | 25 | 50 | 75 | 100;

export type IceLevel = "hot" | "light-ice" | "regular-ice";

export type ToppingId =
  | "cocoa-dust"
  | "cinnamon"
  | "caramel-drizzle"
  | "espresso-foam"
  | "vanilla-cream";

/** Customer's selected modifications applied on top of a predefined drink recipe. */
export interface DrinkModifications {
  readonly size: CupSizeId;
  readonly milk: MilkTypeId;
  readonly sweetness: SweetnessLevel;
  readonly ice: IceLevel;
  readonly toppings: readonly ToppingId[];
}

/** Per-recipe rules defining which modifications are permitted for a specific drink. */
export interface AllowedDrinkModifications {
  readonly sizes: readonly [CupSizeId, ...CupSizeId[]];
  readonly milks: readonly [MilkTypeId, ...MilkTypeId[]];
  readonly iceLevels: readonly [IceLevel, ...IceLevel[]];
  readonly sweetnessLevels: readonly [SweetnessLevel, ...SweetnessLevel[]];
  readonly toppings: readonly ToppingId[];
  readonly maxToppings: number;
}

export type ModificationField =
  | "size"
  | "milk"
  | "sweetness"
  | "ice"
  | "toppings";

export type ModificationIssueCode =
  | "NOT_ALLOWED_FOR_RECIPE"
  | "OPTION_UNAVAILABLE"
  | "MAX_TOPPINGS_EXCEEDED"
  | "DUPLICATE_TOPPING";

export interface ModificationValidationIssue {
  readonly field: ModificationField;
  readonly code: ModificationIssueCode;
  readonly rejectedValue: string;
  readonly message: string;
}

export interface ModificationValidationResult {
  readonly isValid: boolean;
  readonly resolved: DrinkModifications;
  readonly issues: readonly ModificationValidationIssue[];
}

export interface CoffeeBaseVisualToken {
  readonly liquidHex: string;
  readonly cremaHex: string;
  readonly cremaIntensity: number;
  readonly recommendedIce: IceLevel;
}

export interface CoffeeBaseOption {
  readonly id: CoffeeBaseId;
  readonly label: string;
  readonly shortDescription: string;
  readonly priceDeltaCents: number;
  readonly available: boolean;
  readonly visual: CoffeeBaseVisualToken;
}

export interface MilkVisualToken {
  readonly tintHex: string;
  readonly blendFactor: number;
  readonly foamThickness: number;
}

export interface MilkOption {
  readonly id: MilkTypeId;
  readonly label: string;
  readonly shortDescription: string;
  readonly priceDeltaCents: number;
  readonly available: boolean;
  readonly visual: MilkVisualToken;
}

export interface CupSizeVisualToken {
  readonly cupScale: number;
  readonly fillRatio: number;
}

export interface CupSizeOption {
  readonly id: CupSizeId;
  readonly label: string;
  readonly volumeOz: number;
  readonly volumeMl: number;
  readonly priceDeltaCents: number;
  readonly available: boolean;
  readonly visual: CupSizeVisualToken;
}

export interface SweetnessOption {
  readonly id: SweetnessLevel;
  readonly label: string;
  readonly priceDeltaCents: 0;
}

export interface IceVisualToken {
  readonly vesselType: "ceramic" | "glass";
  readonly showSteam: boolean;
  readonly iceCubeCount: number;
}

export interface IceOption {
  readonly id: IceLevel;
  readonly label: string;
  readonly shortDescription: string;
  readonly priceDeltaCents: 0;
  readonly visual: IceVisualToken;
}

export interface ToppingVisualToken {
  readonly colorHex: string;
  readonly layerStyle: "dust" | "drizzle" | "foam";
}

export interface ToppingOption {
  readonly id: ToppingId;
  readonly label: string;
  readonly shortDescription: string;
  readonly priceDeltaCents: number;
  readonly available: boolean;
  readonly visual: ToppingVisualToken;
}
