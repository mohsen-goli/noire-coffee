export type JourneyStageId =
  | "origin-roast"
  | "precision-grinding"
  | "extraction-brewing"
  | "finished-cup";

export interface JourneyScrollRange {
  /** Normalized scroll start in [0, 1]. */
  readonly start: number;
  /** Normalized scroll end in [0, 1]. */
  readonly end: number;
}

export interface JourneyStage {
  readonly id: JourneyStageId;
  readonly stepNumber: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly craftDetailLabel: string;
  readonly craftDetailValue: string;
  readonly scrollRange: JourneyScrollRange;
}

export const JOURNEY_STAGES: readonly [
  JourneyStage,
  JourneyStage,
  JourneyStage,
  JourneyStage,
] = [
  {
    id: "origin-roast",
    stepNumber: "01",
    eyebrow: "High-Altitude Harvest",
    title: "Origin & Roasted Bean",
    subtitle: "Small-lot cherries dried slow and roasted to first crack.",
    description:
      "Grown between 1,800 and 2,150 meters, each single-origin lot is profiled in small batches to preserve floral aromatics, cacao depth, and natural sweetness without scorching the bean.",
    craftDetailLabel: "Roast Profile",
    craftDetailValue: "204 °C · Medium-Dark",
    scrollRange: {
      start: 0,
      end: 0.25,
    },
  },
  {
    id: "precision-grinding",
    stepNumber: "02",
    eyebrow: "Micron Calibration",
    title: "Precision Grinding & Preparation",
    subtitle: "Flat-burr uniformity dosed to the tenth of a gram.",
    description:
      "Immediately before service, beans are milled through aligned steel burrs for an even particle distribution, then distributed and tamped level to prevent channeling under pressure.",
    craftDetailLabel: "Dose & Grind",
    craftDetailValue: "19.5 g · 260 µm",
    scrollRange: {
      start: 0.25,
      end: 0.5,
    },
  },
  {
    id: "extraction-brewing",
    stepNumber: "03",
    eyebrow: "Thermal & Pressure Control",
    title: "Extraction & Brewing",
    subtitle: "Gentle pre-infusion followed by nine bars of steady clarity.",
    description:
      "Filtered water at 93 °C saturates the puck with a quiet four-second bloom before full pressure draws out syrupy espresso oils and dense, hazelnut-toned crema.",
    craftDetailLabel: "Pull Window",
    craftDetailValue: "9 bar · 28 sec · 38 ml",
    scrollRange: {
      start: 0.5,
      end: 0.75,
    },
  },
  {
    id: "finished-cup",
    stepNumber: "04",
    eyebrow: "Texture & Presentation",
    title: "The Finished Cup & Latte Art",
    subtitle: "Steamed microfoam folded into warm stoneware at peak aroma.",
    description:
      "Velvety microfoam is textured to 60 °C and poured in a continuous ribbon, uniting crema and milk into a balanced cup finished with considered restraint.",
    craftDetailLabel: "Service Temp",
    craftDetailValue: "60 °C · Pre-warmed Ceramic",
    scrollRange: {
      start: 0.75,
      end: 1,
    },
  },
];

export const JOURNEY_STAGE_MAP: Readonly<Record<JourneyStageId, JourneyStage>> =
  {
    "origin-roast": JOURNEY_STAGES[0],
    "precision-grinding": JOURNEY_STAGES[1],
    "extraction-brewing": JOURNEY_STAGES[2],
    "finished-cup": JOURNEY_STAGES[3],
  };

/**
 * Resolves the active Bean-to-Cup stage for a normalized scroll progress in [0, 1].
 */
export function getJourneyStageForProgress(progress: number): JourneyStage {
  const clamped = Number.isFinite(progress)
    ? Math.min(1, Math.max(0, progress))
    : 0;

  for (let index = 0; index < JOURNEY_STAGES.length; index += 1) {
    const stage = JOURNEY_STAGES[index];
    const isLastStage = index === JOURNEY_STAGES.length - 1;
    if (
      clamped >= stage.scrollRange.start &&
      (isLastStage
        ? clamped <= stage.scrollRange.end
        : clamped < stage.scrollRange.end)
    ) {
      return stage;
    }
  }

  return JOURNEY_STAGES[0];
}
