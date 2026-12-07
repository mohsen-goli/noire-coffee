import type {
  CoffeeBaseId,
  CoffeeBaseOption,
  CupSizeId,
  CupSizeOption,
  IceLevel,
  IceOption,
  MilkOption,
  MilkTypeId,
  SweetnessLevel,
  SweetnessOption,
  ToppingId,
  ToppingOption,
} from "@/types/customizer";

export const MAX_CUSTOMIZER_TOPPINGS = 3;

export const COFFEE_BASE_OPTIONS: readonly CoffeeBaseOption[] = [
  {
    id: "single-espresso",
    label: "Single Espresso",
    shortDescription: "Bright, aromatic single shot with dense hazelnut crema.",
    priceDeltaCents: 400,
    available: true,
    visual: {
      liquidHex: "#24140e",
      cremaHex: "#c28b56",
      cremaIntensity: 0.9,
      recommendedIce: "hot",
    },
  },
  {
    id: "double-espresso",
    label: "Double Espresso",
    shortDescription: "Full-bodied twin extraction with dark cacao depth.",
    priceDeltaCents: 500,
    available: true,
    visual: {
      liquidHex: "#1e100b",
      cremaHex: "#b87d48",
      cremaIntensity: 1.0,
      recommendedIce: "hot",
    },
  },
  {
    id: "ristretto",
    label: "Velvet Ristretto",
    shortDescription: "Short, syrupy pull concentrating sweetness and body.",
    priceDeltaCents: 450,
    available: true,
    visual: {
      liquidHex: "#1a0d09",
      cremaHex: "#c99058",
      cremaIntensity: 0.95,
      recommendedIce: "hot",
    },
  },
  {
    id: "cold-brew",
    label: "18h Cold Brew",
    shortDescription: "Slow-steeped Ethiopian lot with silky molasses finish.",
    priceDeltaCents: 475,
    available: true,
    visual: {
      liquidHex: "#2c1911",
      cremaHex: "#6e4832",
      cremaIntensity: 0.2,
      recommendedIce: "regular-ice",
    },
  },
  {
    id: "decaf-espresso",
    label: "Swiss Water Decaf",
    shortDescription: "Chemical-free decaffeinated roast with caramel notes.",
    priceDeltaCents: 425,
    available: true,
    visual: {
      liquidHex: "#2a1811",
      cremaHex: "#b98350",
      cremaIntensity: 0.85,
      recommendedIce: "hot",
    },
  },
];

export const MILK_OPTIONS: readonly MilkOption[] = [
  {
    id: "none",
    label: "Black (No Milk)",
    shortDescription: "Pure extraction without dairy or botanical milk.",
    priceDeltaCents: 0,
    available: true,
    visual: {
      tintHex: "#24140e",
      blendFactor: 0,
      foamThickness: 0,
    },
  },
  {
    id: "whole",
    label: "Artisanal Whole Milk",
    shortDescription: "Grass-fed microfoam steamed for natural sweetness.",
    priceDeltaCents: 0,
    available: true,
    visual: {
      tintHex: "#eedcc5",
      blendFactor: 0.65,
      foamThickness: 0.55,
    },
  },
  {
    id: "oat",
    label: "Barista Oat",
    shortDescription:
      "Velvety Scandinavian oat blend with subtle grain warmth.",
    priceDeltaCents: 100,
    available: true,
    visual: {
      tintHex: "#e6d2b5",
      blendFactor: 0.68,
      foamThickness: 0.6,
    },
  },
  {
    id: "almond",
    label: "Roasted Almond",
    shortDescription: "Light, nutty pour calibrated for specialty espresso.",
    priceDeltaCents: 100,
    available: true,
    visual: {
      tintHex: "#efe3d1",
      blendFactor: 0.58,
      foamThickness: 0.45,
    },
  },
  {
    id: "coconut",
    label: "Organic Coconut",
    shortDescription: "Subtle tropical creaminess with a clean finish.",
    priceDeltaCents: 100,
    available: true,
    visual: {
      tintHex: "#f3ece1",
      blendFactor: 0.62,
      foamThickness: 0.4,
    },
  },
];

export const CUP_SIZE_OPTIONS: readonly CupSizeOption[] = [
  {
    id: "piccolo",
    label: "Piccolo (6 oz)",
    volumeOz: 6,
    volumeMl: 180,
    priceDeltaCents: -50,
    available: true,
    visual: {
      cupScale: 0.86,
      fillRatio: 0.78,
    },
  },
  {
    id: "regular",
    label: "Regular (10 oz)",
    volumeOz: 10,
    volumeMl: 300,
    priceDeltaCents: 0,
    available: true,
    visual: {
      cupScale: 1.0,
      fillRatio: 0.84,
    },
  },
  {
    id: "grande",
    label: "Grande (14 oz)",
    volumeOz: 14,
    volumeMl: 415,
    priceDeltaCents: 100,
    available: true,
    visual: {
      cupScale: 1.14,
      fillRatio: 0.88,
    },
  },
];

export const SWEETNESS_OPTIONS: readonly SweetnessOption[] = [
  { id: 0, label: "Unsweetened", priceDeltaCents: 0 },
  { id: 25, label: "25% Subtle", priceDeltaCents: 0 },
  { id: 50, label: "50% Balanced", priceDeltaCents: 0 },
  { id: 75, label: "75% Rich", priceDeltaCents: 0 },
  { id: 100, label: "100% Classic", priceDeltaCents: 0 },
];

export const ICE_OPTIONS: readonly IceOption[] = [
  {
    id: "hot",
    label: "Served Hot",
    shortDescription: "Pre-warmed artisanal ceramic cup.",
    priceDeltaCents: 0,
    visual: {
      vesselType: "ceramic",
      showSteam: true,
      iceCubeCount: 0,
    },
  },
  {
    id: "light-ice",
    label: "Light Ice",
    shortDescription: "Chilled glass vessel with minimal dilution.",
    priceDeltaCents: 0,
    visual: {
      vesselType: "glass",
      showSteam: false,
      iceCubeCount: 4,
    },
  },
  {
    id: "regular-ice",
    label: "Regular Ice",
    shortDescription: "Crisp iced pour over crystal cubes.",
    priceDeltaCents: 0,
    visual: {
      vesselType: "glass",
      showSteam: false,
      iceCubeCount: 8,
    },
  },
];

export const TOPPING_OPTIONS: readonly ToppingOption[] = [
  {
    id: "cocoa-dust",
    label: "Valrhona Cocoa Dust",
    shortDescription: "Fine single-estate dark cacao finish.",
    priceDeltaCents: 50,
    available: true,
    visual: {
      colorHex: "#4b2b1c",
      layerStyle: "dust",
    },
  },
  {
    id: "cinnamon",
    label: "Ceylon Cinnamon",
    shortDescription: "Warm aromatic spice dusted over foam.",
    priceDeltaCents: 50,
    available: true,
    visual: {
      colorHex: "#8c4f2b",
      layerStyle: "dust",
    },
  },
  {
    id: "caramel-drizzle",
    label: "Salted Caramel Drizzle",
    shortDescription: "Slow-simmered amber caramel lattice.",
    priceDeltaCents: 75,
    available: true,
    visual: {
      colorHex: "#b56a2d",
      layerStyle: "drizzle",
    },
  },
  {
    id: "espresso-foam",
    label: "Espresso Cold Foam",
    shortDescription: "Aerated espresso crema crown.",
    priceDeltaCents: 125,
    available: true,
    visual: {
      colorHex: "#c79b74",
      layerStyle: "foam",
    },
  },
  {
    id: "vanilla-cream",
    label: "Madagascar Vanilla Cream",
    shortDescription: "Silky vanilla bean micro-cream float.",
    priceDeltaCents: 100,
    available: true,
    visual: {
      colorHex: "#f5e9d6",
      layerStyle: "foam",
    },
  },
];

function indexById<
  TId extends string | number,
  TOption extends { readonly id: TId },
>(options: readonly TOption[]): Readonly<Record<TId, TOption>> {
  const record = {} as Record<TId, TOption>;
  for (const option of options) {
    record[option.id] = option;
  }
  return record;
}

export const COFFEE_BASE_MAP: Readonly<Record<CoffeeBaseId, CoffeeBaseOption>> =
  indexById(COFFEE_BASE_OPTIONS);

export const MILK_MAP: Readonly<Record<MilkTypeId, MilkOption>> =
  indexById(MILK_OPTIONS);

export const CUP_SIZE_MAP: Readonly<Record<CupSizeId, CupSizeOption>> =
  indexById(CUP_SIZE_OPTIONS);

export const SWEETNESS_MAP: Readonly<Record<SweetnessLevel, SweetnessOption>> =
  indexById(SWEETNESS_OPTIONS);

export const ICE_MAP: Readonly<Record<IceLevel, IceOption>> =
  indexById(ICE_OPTIONS);

export const TOPPING_MAP: Readonly<Record<ToppingId, ToppingOption>> =
  indexById(TOPPING_OPTIONS);
