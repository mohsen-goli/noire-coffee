/**
 * The Bean-to-Cup story, told in six movements.
 *
 * Each stage owns a normalized scroll window used by both the pinned GSAP
 * timeline (desktop) and the natural-scroll reveal stack (mobile).
 */

export type JourneyStageId =
  | "harvest"
  | "roast"
  | "grind"
  | "extract"
  | "milk"
  | "cup";

export interface JourneyScrollRange {
  /** Normalized scroll start in [0, 1]. */
  readonly start: number;
  /** Normalized scroll end in [0, 1]. */
  readonly end: number;
}

export interface JourneyStage {
  readonly id: JourneyStageId;
  readonly index: number;
  readonly stepNumber: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly emphasis: string;
  readonly subtitle: string;
  readonly description: string;
  readonly details: readonly {
    readonly label: string;
    readonly value: string;
  }[];
  readonly scrollRange: JourneyScrollRange;
}

export const JOURNEY_STAGES: readonly JourneyStage[] = [
  {
    id: "harvest",
    index: 0,
    stepNumber: "01",
    eyebrow: "Movement One — Origin",
    title: "Cherries picked",
    emphasis: "by hand, at altitude",
    subtitle: "1,850–2,100 m · Gedeb, Yirgacheffe",
    description:
      "Only fully ripe cherries are taken — eleven kilos of fruit for one kilo of green coffee. Picked at first light, floated, and pulped the same afternoon so the sugars never have time to turn.",
    details: [
      { label: "Altitude", value: "2,050 m" },
      { label: "Harvest", value: "Nov — Jan" },
      { label: "Selector", value: "Manual float" },
    ],
    scrollRange: { start: 0, end: 0.1667 },
  },
  {
    id: "roast",
    index: 1,
    stepNumber: "02",
    eyebrow: "Movement Two — Roast",
    title: "Twelve minutes",
    emphasis: "to first crack",
    subtitle: "204 °C drum · 11.4% development",
    description:
      "A 12 kg drum, a declining air curve, and a roaster who listens rather than reads. First crack arrives at 9:40; we carry the bean just long enough to build structure, never long enough to flatten the origin.",
    details: [
      { label: "Charge", value: "198 °C" },
      { label: "First crack", value: "9:40" },
      { label: "Development", value: "11.4%" },
    ],
    scrollRange: { start: 0.1667, end: 0.3333 },
  },
  {
    id: "grind",
    index: 2,
    stepNumber: "03",
    eyebrow: "Movement Three — Grind",
    title: "Milled to",
    emphasis: "a tenth of a gram",
    subtitle: "Flat 83 mm burrs · 260 µm",
    description:
      "Ground on demand, never before. A 19.5 g dose at 260 µm gives us an even particle bed — the difference between a shot that channels and a shot that blooms.",
    details: [
      { label: "Dose", value: "19.5 g" },
      { label: "Particle", value: "260 µm" },
      { label: "Burrs", value: "83 mm flat" },
    ],
    scrollRange: { start: 0.3333, end: 0.5 },
  },
  {
    id: "extract",
    index: 3,
    stepNumber: "04",
    eyebrow: "Movement Four — Extraction",
    title: "Nine bars,",
    emphasis: "twenty-eight seconds",
    subtitle: "93 °C · 1:2 ratio · 38 ml",
    description:
      "Four seconds of pre-infusion saturate the puck at low pressure before the pump ramps. What comes out is a tiger-striped stream of crema that smells of cocoa and warm sugar.",
    details: [
      { label: "Pressure", value: "9 bar" },
      { label: "Yield", value: "38 ml" },
      { label: "TDS", value: "9.8%" },
    ],
    scrollRange: { start: 0.5, end: 0.6667 },
  },
  {
    id: "milk",
    index: 4,
    stepNumber: "05",
    eyebrow: "Movement Five — Texture",
    title: "Microfoam",
    emphasis: "folded, not whipped",
    subtitle: "Whole milk · 60 °C · 0.4 mm bubbles",
    description:
      "Air is introduced for three seconds at the surface, then the tip drops and the vortex does the rest. The result is wet paint — pourable, glossy, and sweet enough to need no sugar at all.",
    details: [
      { label: "Temp", value: "60 °C" },
      { label: "Bubble", value: "0.4 mm" },
      { label: "Stretch", value: "3 sec" },
    ],
    scrollRange: { start: 0.6667, end: 0.8333 },
  },
  {
    id: "cup",
    index: 5,
    stepNumber: "06",
    eyebrow: "Movement Six — The Cup",
    title: "Aroma,",
    emphasis: "texture, warmth",
    subtitle: "Pre-warmed stoneware · served at 58 °C",
    description:
      "Everything before this moment exists only to protect these ninety seconds. Cream, cocoa, and a clean dry finish that makes the next sip inevitable.",
    details: [
      { label: "Serve", value: "58 °C" },
      { label: "Vessel", value: "Stoneware" },
      { label: "Window", value: "90 sec" },
    ],
    scrollRange: { start: 0.8333, end: 1 },
  },
];

export const JOURNEY_STAGE_COUNT = JOURNEY_STAGES.length;

export const JOURNEY_STAGE_MAP: Readonly<Record<JourneyStageId, JourneyStage>> =
  {
    harvest: JOURNEY_STAGES[0],
    roast: JOURNEY_STAGES[1],
    grind: JOURNEY_STAGES[2],
    extract: JOURNEY_STAGES[3],
    milk: JOURNEY_STAGES[4],
    cup: JOURNEY_STAGES[5],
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
        ? clamped <= stage.scrollRange.end + 0.0001
        : clamped < stage.scrollRange.end)
    ) {
      return stage;
    }
  }

  return JOURNEY_STAGES[0];
}
