export interface MarqueeProps {
  readonly items: readonly string[];
  readonly tone?: "dark" | "light";
  readonly className?: string;
  readonly separator?: string;
}

/**
 * CSS-only infinite marquee — no JS, pauses on hover and focus, disabled for
 * reduced-motion users via the global stylesheet.
 */
export function Marquee({
  items,
  tone = "dark",
  className = "",
  separator = "✳",
}: MarqueeProps) {
  const row = (
    <ul className="flex shrink-0 items-center gap-10 pr-10">
      {items.map((item) => (
        <li key={item} className="flex shrink-0 items-center gap-10">
          <span className="whitespace-nowrap">{item}</span>
          <span aria-hidden="true" className="opacity-35">
            {separator}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className={[
        "marquee overflow-hidden py-5",
        tone === "dark"
          ? "border-y border-hairline-dark bg-espresso-deep text-cream/60"
          : "border-y border-hairline-light bg-ivory text-espresso/70",
        className,
      ].join(" ")}
      aria-hidden="true"
    >
      <div className="marquee-track flex w-max items-center">
        {row}
        {row}
      </div>
    </div>
  );
}
