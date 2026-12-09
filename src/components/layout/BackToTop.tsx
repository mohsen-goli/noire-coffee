"use client";

export function BackToTop() {
  return (
    <button
      type="button"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        })
      }
      className="link-underline text-cream/50 transition-colors hover:text-ivory focus-visible:outline-offset-4"
    >
      Back to top ↑
    </button>
  );
}
