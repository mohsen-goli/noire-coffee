"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

export interface CanvasErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
  readonly title?: string;
  readonly description?: string;
  readonly className?: string;
  readonly onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface CanvasErrorBoundaryState {
  readonly hasError: boolean;
}

const DEFAULT_TITLE = "3D studio preview unavailable";
const DEFAULT_DESCRIPTION =
  "Your browser could not initialize the interactive 3D coffee studio. You can continue exploring the rest of the experience or retry loading the scene.";

export class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  public override state: CanvasErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback !== undefined) {
      return this.props.fallback;
    }

    const title = this.props.title ?? DEFAULT_TITLE;
    const description = this.props.description ?? DEFAULT_DESCRIPTION;

    return (
      <div
        role="region"
        aria-label={title}
        className={`flex h-full min-h-[320px] w-full flex-col items-center justify-center border border-hairline-dark bg-espresso-deep px-6 py-10 text-center text-ivory ${this.props.className ?? ""}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          className="h-16 w-16 text-cream/75"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M30 48h54v20c0 14.912-12.088 27-27 27s-27-12.088-27-27V48Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M84 54h7.5a9.5 9.5 0 0 1 0 19H84"
          />
          <path strokeLinecap="round" d="M22 101h70" />
        </svg>

        <h3 className="mt-5 font-display text-2xl tracking-[0.04em] text-cream">
          {title}
        </h3>

        <p className="mt-2 max-w-[38ch] text-sm leading-relaxed tracking-[0.01em] text-cream-muted">
          {description}
        </p>

        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center border border-cream/30 bg-espresso px-6 py-2.5 text-sm font-medium tracking-[0.03em] text-ivory transition-colors duration-200 hover:border-cream hover:bg-mocha focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
        >
          Retry 3D View
        </button>
      </div>
    );
  }
}