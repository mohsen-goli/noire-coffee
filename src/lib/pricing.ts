import {
  CUP_SIZE_MAP,
  ICE_MAP,
  MAX_CUSTOMIZER_TOPPINGS,
  MILK_MAP,
  SWEETNESS_MAP,
  TOPPING_MAP,
} from "@/data/customizerOptions";
import { formatWeightGrams } from "@/lib/format";
import type { AddDrinkResult, BeanCartItem, DrinkCartItem } from "@/types/cart";
import type {
  CupSizeId,
  DrinkModifications,
  IceLevel,
  MilkTypeId,
  ModificationValidationIssue,
  ModificationValidationResult,
  SweetnessLevel,
  ToppingId,
} from "@/types/customizer";
import type { BeanOrigin, CoffeeProduct } from "@/types/menu";

export function normalizePositiveQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 1;
  }
  return Math.max(1, Math.floor(quantity));
}

export function sortUniqueToppings(
  toppings: readonly ToppingId[],
): readonly ToppingId[] {
  return [...new Set(toppings)].sort();
}

function validateSizeValue(
  product: CoffeeProduct,
  size: CupSizeId,
  fallback: CupSizeId,
  labelPrefix: string,
  issues: ModificationValidationIssue[],
): CupSizeId {
  const sizeOption = CUP_SIZE_MAP[size];
  if (!sizeOption || !sizeOption.available) {
    issues.push({
      field: "size",
      code: "OPTION_UNAVAILABLE",
      rejectedValue: size,
      message: `${labelPrefix}: Cup size "${size}" is currently unavailable.`,
    });
    return fallback;
  }

  if (!product.allowedModifications.sizes.includes(size)) {
    issues.push({
      field: "size",
      code: "NOT_ALLOWED_FOR_RECIPE",
      rejectedValue: size,
      message: `${labelPrefix}: ${product.name} cannot be prepared in size "${sizeOption.label}".`,
    });
    return fallback;
  }

  return size;
}

function validateMilkValue(
  product: CoffeeProduct,
  milk: MilkTypeId,
  fallback: MilkTypeId,
  labelPrefix: string,
  issues: ModificationValidationIssue[],
): MilkTypeId {
  const milkOption = MILK_MAP[milk];
  if (!milkOption || !milkOption.available) {
    issues.push({
      field: "milk",
      code: "OPTION_UNAVAILABLE",
      rejectedValue: milk,
      message: `${labelPrefix}: Milk option "${milk}" is currently unavailable.`,
    });
    return fallback;
  }

  if (!product.allowedModifications.milks.includes(milk)) {
    issues.push({
      field: "milk",
      code: "NOT_ALLOWED_FOR_RECIPE",
      rejectedValue: milk,
      message: `${labelPrefix}: ${product.name} does not allow "${milkOption.label}".`,
    });
    return fallback;
  }

  return milk;
}

function validateSweetnessValue(
  product: CoffeeProduct,
  sweetness: SweetnessLevel,
  fallback: SweetnessLevel,
  labelPrefix: string,
  issues: ModificationValidationIssue[],
): SweetnessLevel {
  const sweetnessOption = SWEETNESS_MAP[sweetness];
  if (
    !sweetnessOption ||
    !product.allowedModifications.sweetnessLevels.includes(sweetness)
  ) {
    issues.push({
      field: "sweetness",
      code: "NOT_ALLOWED_FOR_RECIPE",
      rejectedValue: String(sweetness),
      message: `${labelPrefix}: ${product.name} does not allow ${sweetness}% sweetness.`,
    });
    return fallback;
  }

  return sweetness;
}

function validateIceValue(
  product: CoffeeProduct,
  ice: IceLevel,
  fallback: IceLevel,
  labelPrefix: string,
  issues: ModificationValidationIssue[],
): IceLevel {
  const iceOption = ICE_MAP[ice];
  if (!iceOption || !product.allowedModifications.iceLevels.includes(ice)) {
    issues.push({
      field: "ice",
      code: "NOT_ALLOWED_FOR_RECIPE",
      rejectedValue: ice,
      message: `${labelPrefix}: ${product.name} cannot be served as "${ice}".`,
    });
    return fallback;
  }

  return ice;
}

function validateToppingsList(
  product: CoffeeProduct,
  toppings: readonly ToppingId[],
  labelPrefix: string,
  issues: ModificationValidationIssue[],
): readonly ToppingId[] {
  const effectiveMaxToppings = Math.min(
    MAX_CUSTOMIZER_TOPPINGS,
    Math.max(0, product.allowedModifications.maxToppings),
  );
  const acceptedToppings: ToppingId[] = [];
  const seen = new Set<ToppingId>();

  for (const toppingId of toppings) {
    if (seen.has(toppingId)) {
      issues.push({
        field: "toppings",
        code: "DUPLICATE_TOPPING",
        rejectedValue: toppingId,
        message: `${labelPrefix}: Topping "${toppingId}" was selected more than once.`,
      });
      continue;
    }

    // Mark as seen immediately so repeated toppings are caught even if invalid
    seen.add(toppingId);

    const toppingOption = TOPPING_MAP[toppingId];
    if (!toppingOption || !toppingOption.available) {
      issues.push({
        field: "toppings",
        code: "OPTION_UNAVAILABLE",
        rejectedValue: toppingId,
        message: `${labelPrefix}: Topping "${toppingId}" is currently unavailable.`,
      });
      continue;
    }

    if (!product.allowedModifications.toppings.includes(toppingId)) {
      issues.push({
        field: "toppings",
        code: "NOT_ALLOWED_FOR_RECIPE",
        rejectedValue: toppingId,
        message: `${labelPrefix}: ${product.name} does not allow "${toppingOption.label}".`,
      });
      continue;
    }

    if (acceptedToppings.length >= effectiveMaxToppings) {
      issues.push({
        field: "toppings",
        code: "MAX_TOPPINGS_EXCEEDED",
        rejectedValue: toppingId,
        message: `${labelPrefix}: ${product.name} allows at most ${effectiveMaxToppings} topping(s).`,
      });
      continue;
    }

    acceptedToppings.push(toppingId);
  }

  return sortUniqueToppings(acceptedToppings);
}

/**
 * Two-stage validation:
 * 1) Independently validates the full product.defaultRecipe (so broken catalog
 *    defaults are never hidden by customer overrides).
 * 2) Validates any customer-provided modifications in `requested`.
 */
export function validateDrinkModifications(
  product: CoffeeProduct,
  requested?: Partial<DrinkModifications>,
): ModificationValidationResult {
  const defaults = product.defaultRecipe;
  const allowed = product.allowedModifications;
  const issues: ModificationValidationIssue[] = [];

  // Stage 1: Validate the complete baseline defaultRecipe independently
  const baselineSize = validateSizeValue(
    product,
    defaults.size,
    allowed.sizes[0],
    "Default recipe",
    issues,
  );
  const baselineMilk = validateMilkValue(
    product,
    defaults.milk,
    allowed.milks[0],
    "Default recipe",
    issues,
  );
  const baselineSweetness = validateSweetnessValue(
    product,
    defaults.sweetness,
    allowed.sweetnessLevels[0],
    "Default recipe",
    issues,
  );
  const baselineIce = validateIceValue(
    product,
    defaults.ice,
    allowed.iceLevels[0],
    "Default recipe",
    issues,
  );
  const baselineToppings = validateToppingsList(
    product,
    defaults.toppings,
    "Default recipe",
    issues,
  );

  // Stage 2: Independently validate customer overrides (without re-flagging defaults)
  const resolvedSize =
    requested?.size !== undefined
      ? validateSizeValue(
          product,
          requested.size,
          baselineSize,
          "Customer selection",
          issues,
        )
      : baselineSize;

  const resolvedMilk =
    requested?.milk !== undefined
      ? validateMilkValue(
          product,
          requested.milk,
          baselineMilk,
          "Customer selection",
          issues,
        )
      : baselineMilk;

  const resolvedSweetness =
    requested?.sweetness !== undefined
      ? validateSweetnessValue(
          product,
          requested.sweetness,
          baselineSweetness,
          "Customer selection",
          issues,
        )
      : baselineSweetness;

  const resolvedIce =
    requested?.ice !== undefined
      ? validateIceValue(
          product,
          requested.ice,
          baselineIce,
          "Customer selection",
          issues,
        )
      : baselineIce;

  const resolvedToppings =
    requested?.toppings !== undefined
      ? validateToppingsList(
          product,
          requested.toppings,
          "Customer selection",
          issues,
        )
      : baselineToppings;

  return {
    isValid: issues.length === 0,
    resolved: {
      size: resolvedSize,
      milk: resolvedMilk,
      sweetness: resolvedSweetness,
      ice: resolvedIce,
      toppings: resolvedToppings,
    },
    issues,
  };
}

function sumToppingsCents(toppings: readonly ToppingId[]): number {
  return sortUniqueToppings(toppings).reduce((sum, toppingId) => {
    const option = TOPPING_MAP[toppingId];
    return sum + (option?.priceDeltaCents ?? 0);
  }, 0);
}

/**
 * Calculates unit price in integer cents using relative-to-default deltas.
 * When modifications match product.defaultRecipe, the delta is 0 and the
 * returned value equals product.basePriceCents exactly.
 */
export function calculateDrinkPriceCents(
  product: CoffeeProduct,
  validatedModifications: DrinkModifications,
): number {
  const defaults = product.defaultRecipe;

  const sizeDelta =
    (CUP_SIZE_MAP[validatedModifications.size]?.priceDeltaCents ?? 0) -
    (CUP_SIZE_MAP[defaults.size]?.priceDeltaCents ?? 0);

  const milkDelta =
    (MILK_MAP[validatedModifications.milk]?.priceDeltaCents ?? 0) -
    (MILK_MAP[defaults.milk]?.priceDeltaCents ?? 0);

  const sweetnessDelta =
    (SWEETNESS_MAP[validatedModifications.sweetness]?.priceDeltaCents ?? 0) -
    (SWEETNESS_MAP[defaults.sweetness]?.priceDeltaCents ?? 0);

  const iceDelta =
    (ICE_MAP[validatedModifications.ice]?.priceDeltaCents ?? 0) -
    (ICE_MAP[defaults.ice]?.priceDeltaCents ?? 0);

  const toppingsDelta =
    sumToppingsCents(validatedModifications.toppings) -
    sumToppingsCents(defaults.toppings);

  const totalCents =
    product.basePriceCents +
    sizeDelta +
    milkDelta +
    sweetnessDelta +
    iceDelta +
    toppingsDelta;

  return Math.max(0, Math.round(totalCents));
}

export function buildDrinkCartItemId(
  productId: string,
  modifications: DrinkModifications,
): string {
  const sortedToppings = sortUniqueToppings(modifications.toppings);
  const toppingsPart =
    sortedToppings.length > 0 ? sortedToppings.join(",") : "none";

  return [
    "drink",
    productId,
    modifications.size,
    modifications.milk,
    String(modifications.sweetness),
    modifications.ice,
    toppingsPart,
  ].join("|");
}

export function buildBeanCartItemId(productId: string): string {
  return `bean:${productId}`;
}

export function buildDrinkSummaryLines(
  modifications: DrinkModifications,
): readonly string[] {
  const size = CUP_SIZE_MAP[modifications.size];
  const ice = ICE_MAP[modifications.ice];
  const milk = MILK_MAP[modifications.milk];
  const sweetness = SWEETNESS_MAP[modifications.sweetness];

  const lines: string[] = [
    `${size.label} · ${ice.label}`,
    `${milk.label} · ${sweetness.label}`,
  ];

  const sortedToppings = sortUniqueToppings(modifications.toppings);
  if (sortedToppings.length > 0) {
    lines.push(sortedToppings.map((id) => TOPPING_MAP[id].label).join(" · "));
  }

  return lines;
}

export type CreateDrinkCartItemResult =
  | {
      readonly accepted: true;
      readonly item: DrinkCartItem;
      readonly issues: readonly [];
    }
  | (AddDrinkResult & { readonly accepted: false });

export function createDrinkCartItem(
  product: CoffeeProduct,
  requestedModifications?: Partial<DrinkModifications>,
  quantity = 1,
): CreateDrinkCartItemResult {
  if (!product.available) {
    return {
      accepted: false,
      reason: "PRODUCT_UNAVAILABLE",
      issues: [],
    };
  }

  const validation = validateDrinkModifications(
    product,
    requestedModifications,
  );
  if (!validation.isValid) {
    return {
      accepted: false,
      reason: "INVALID_MODIFICATIONS",
      issues: validation.issues,
    };
  }

  const normalizedMods = validation.resolved;

  return {
    accepted: true,
    issues: [],
    item: {
      itemType: "drink",
      cartItemId: buildDrinkCartItemId(product.id, normalizedMods),
      productId: product.id,
      name: product.name,
      modifications: normalizedMods,
      summaryLines: buildDrinkSummaryLines(normalizedMods),
      unitPriceCents: calculateDrinkPriceCents(product, normalizedMods),
      quantity: normalizePositiveQuantity(quantity),
      imageSrc: product.imageSrc,
    },
  };
}

export function createBeanCartItem(
  product: BeanOrigin,
  quantity = 1,
): BeanCartItem | null {
  if (!product.available) {
    return null;
  }

  return {
    itemType: "bean",
    cartItemId: buildBeanCartItemId(product.id),
    productId: product.id,
    name: product.name,
    metaLine: `${formatWeightGrams(product.weightGrams)} · ${product.originCountry}`,
    unitPriceCents: Math.max(0, Math.round(product.priceCents)),
    quantity: normalizePositiveQuantity(quantity),
    imageSrc: product.imageSrc,
  };
}
