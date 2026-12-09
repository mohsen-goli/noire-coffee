import type { FlavourProfile } from "@/types/menu";

const AXES = [
  { key: "body", label: "Body" },
  { key: "acidity", label: "Acidity" },
  { key: "sweetness", label: "Sweetness" },
  { key: "aroma", label: "Aroma" },
] as const;

export interface FlavourCompassProps {
  readonly profile: FlavourProfile;
  readonly tone?: "dark" | "light";
  readonly compact?: boolean;
  readonly className?: string;
}

/**
 * Four-axis taste signature rendered as bars — server component, no JS.
 */
export function FlavourCompass({
  profile,
  tone = "dark",
  compact = false,
  className = "",
}: FlavourCompassProps) {
  const trackClass =
    tone === "dark" ? "bg-cream/12" : "bg-espresso/12";
  const fillClass = tone === "dark" ? "bg-cream/80" : "bg-espresso/75";
  const labelClass =
    tone === "dark" ? "text-cream-faint" : "text-espresso-faint";
  const valueClass = tone === "dark" ? "text-cream" : "text-espresso";

  return (
    <dl
      className={[
        "grid gap-x-5",
        compact ? "grid-cols-2 gap-y-2.5" : "grid-cols-1 gap-y-3",
        className,
      ].join(" ")}
    >
      {AXES.map((axis) => {
        const value = Math.max(0, Math.min(5, profile[axis.key]));
        return (
          <div key={axis.key} className="flex items-center gap-3">
            <dt
              className={`w-[4.5rem] shrink-0 text-[0.625rem] tracking-[0.14em] uppercase ${labelClass}`}
            >
              {axis.label}
            </dt>
            <dd className="flex flex-1 items-center gap-2.5">
              <span
                className={`relative h-px flex-1 ${trackClass}`}
                aria-hidden="true"
              >
                <span
                  className={`absolute inset-y-0 left-0 ${fillClass}`}
                  style={{ width: `${(value / 5) * 100}%` }}
                />
              </span>
              <span
                className={`w-6 shrink-0 text-right text-[0.625rem] tabular-nums ${valueClass}`}
              >
                {value}
                <span className="sr-only"> out of 5</span>
              </span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
