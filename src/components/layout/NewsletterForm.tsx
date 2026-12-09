"use client";

import { useId, useState } from "react";

type Status = "idle" | "error" | "success";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter capture.
 *
 * There is no mailing-list backend in this demo, so the form validates locally
 * and states plainly that nothing was transmitted. No fake "subscribed" network
 * call is simulated.
 */
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const inputId = useId();
  const messageId = useId();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();

    if (!EMAIL_PATTERN.test(trimmed)) {
      setStatus("error");
      return;
    }

    setStatus("success");
    setEmail("");
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-[26rem]">
      <label
        htmlFor={inputId}
        className="block text-[0.625rem] tracking-[0.2em] uppercase text-cream-faint"
      >
        The dispatch — one letter a month
      </label>

      <div className="mt-3 flex items-end gap-3">
        <input
          id={inputId}
          type="email"
          name="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status !== "idle") {
              setStatus("idle");
            }
          }}
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={status === "error"}
          aria-describedby={messageId}
          className="field-line min-h-[44px] w-full pb-2 text-sm text-ivory placeholder:text-cream/25"
        />

        <button
          type="submit"
          className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 border border-cream/30 px-4 text-[0.75rem] font-medium tracking-[0.08em] uppercase text-cream transition-colors duration-300 hover:border-cream hover:bg-cream hover:text-espresso focus-visible:outline-offset-2"
        >
          Join
          <span
            aria-hidden="true"
            className="transition-transform duration-500 group-hover:translate-x-1"
          >
            →
          </span>
        </button>
      </div>

      <p
        id={messageId}
        role="status"
        aria-live="polite"
        className={[
          "mt-3 text-[0.6875rem] leading-relaxed",
          status === "error" ? "text-sand" : "text-cream/35",
        ].join(" ")}
      >
        {status === "error"
          ? "That address does not look complete — please check it."
          : status === "success"
            ? "Looks good. This demo has no mailing-list backend, so nothing was sent — connect a provider to enable the dispatch."
            : "Roast dates, new lots, and occasional arguments about water. No tracking pixels."}
      </p>
    </form>
  );
}
