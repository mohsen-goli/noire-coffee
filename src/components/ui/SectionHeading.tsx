import type { ReactNode } from "react";

export interface SectionHeadingProps {
  readonly index: string;
  readonly eyebrow: string;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly align?: "left" | "center";
  readonly tone?: "dark" | "light";
  readonly className?: string;
  readonly aside?: ReactNode;
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  className = "",
  aside,
}: SectionHeadingProps) {
  const isDark = tone === "dark";

  return (
    <div
      className={[
        "flex flex-col gap-8",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      ].join(" ")}
    >
      <div className={align === "center" ? "max-w-[46rem]" : "max-w-[46rem]"}>
        <div
          className={[
            "flex items-center gap-3",
            align === "center" ? "justify-center" : "",
          ].join(" ")}
        >
          <span
            className={`numeral text-[0.6875rem] tracking-[0.2em] ${
              isDark ? "text-copper" : "text-mocha"
            }`}
          >
            {index}
          </span>
          <span
            aria-hidden="true"
            className={`h-px w-8 ${isDark ? "bg-cream/25" : "bg-espresso/20"}`}
          />
          <span
            className={`eyebrow ${isDark ? "text-cream-muted" : "text-espresso-muted"}`}
          >
            {eyebrow}
          </span>
        </div>

        <h2
          className={`display-section mt-5 ${
            isDark ? "text-ivory" : "text-espresso"
          }`}
        >
          {title}
        </h2>

        {description ? (
          <p
            className={`body-editorial mt-6 ${
              isDark ? "text-cream-muted" : "text-espresso-muted"
            }`}
          >
            {description}
          </p>
        ) : null}
      </div>

      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}
