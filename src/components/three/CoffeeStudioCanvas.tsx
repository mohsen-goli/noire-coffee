"use client";

import {
  Canvas,
  type CanvasProps,
  type GLProps,
  type RootState,
} from "@react-three/fiber";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ACESFilmicToneMapping, SRGBColorSpace } from "three";
import { CanvasErrorBoundary } from "@/components/three/CanvasErrorBoundary";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface CoffeeStudioCanvasProps extends Omit<
  CanvasProps,
  "children" | "fallback" | "onError" | "role" | "aria-label"
> {
  readonly children: ReactNode;
  readonly ariaLabel?: string;
  readonly containerRole?: "region" | "img";
  readonly className?: string;
  readonly errorTitle?: string;
  readonly errorDescription?: string;
  readonly errorFallback?: ReactNode;
  readonly onBoundaryError?: (error: Error) => void;
}

const DEFAULT_CAMERA: NonNullable<CanvasProps["camera"]> = {
  position: [0, 1.24, 2.85],
  fov: 34,
  near: 0.1,
  far: 50,
};

const DEFAULT_DPR_MOTION: [number, number] = [1, 2];
const DEFAULT_DPR_REDUCED: [number, number] = [1, 1.5];

const DEFAULT_GL_OPTIONS = {
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
  toneMapping: ACESFilmicToneMapping,
  toneMappingExposure: 1.05,
  outputColorSpace: SRGBColorSpace,
} as const;

type GlOptionsObject = Exclude<
  GLProps,
  ((...args: never[]) => unknown) | { render: unknown }
>;

function isGlOptionsObject(gl: GLProps | undefined): gl is GlOptionsObject {
  if (!gl || typeof gl === "function") {
    return false;
  }
  return !("render" in gl);
}

function subscribeNoop(): () => void {
  return () => {};
}

function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

export function CoffeeStudioCanvas({
  children,
  ariaLabel = "Interactive 3D NOIRÉ coffee studio",
  containerRole = "region",
  className = "",
  errorTitle,
  errorDescription,
  errorFallback,
  onBoundaryError,
  camera,
  dpr,
  gl,
  frameloop = "always",
  shadows = true,
  onCreated,
  ...restCanvasProps
}: CoffeeStudioCanvasProps) {
  const isClient = useIsClient();
  const reducedMotion = useReducedMotion();

  const rootStateRef = useRef<RootState | null>(null);
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(
    null,
  );
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const resolvedCamera = useMemo(() => camera ?? DEFAULT_CAMERA, [camera]);

  const resolvedDpr = useMemo(
    () => dpr ?? (reducedMotion ? DEFAULT_DPR_REDUCED : DEFAULT_DPR_MOTION),
    [dpr, reducedMotion],
  );

  const resolvedGl = useMemo<GLProps>(() => {
    if (!gl) {
      return DEFAULT_GL_OPTIONS;
    }
    if (!isGlOptionsObject(gl)) {
      return gl;
    }
    return { ...DEFAULT_GL_OPTIONS, ...gl };
  }, [gl]);

  const handleCreated = useCallback(
    (state: RootState) => {
      rootStateRef.current = state;
      setCanvasElement(state.gl.domElement);
      onCreated?.(state);
    },
    [onCreated],
  );

  useEffect(() => {
    if (!canvasElement) {
      return;
    }

    function handleContextLost(event: Event) {
      event.preventDefault();
      setContextLost(true);
    }

    function handleContextRestored() {
      setContextLost(false);
      rootStateRef.current?.invalidate();
    }

    canvasElement.addEventListener("webglcontextlost", handleContextLost);
    canvasElement.addEventListener(
      "webglcontextrestored",
      handleContextRestored,
    );

    return () => {
      canvasElement.removeEventListener("webglcontextlost", handleContextLost);
      canvasElement.removeEventListener(
        "webglcontextrestored",
        handleContextRestored,
      );
    };
  }, [canvasElement]);

  const handleReloadCanvas = useCallback(() => {
    rootStateRef.current = null;
    setCanvasElement(null);
    setContextLost(false);
    setCanvasKey((prev) => prev + 1);
  }, []);

  const staticPlaceholder = (
    <div className="flex h-full w-full items-center justify-center bg-espresso-deep/90 text-xs tracking-[0.14em] uppercase text-cream-muted">
      NOIRÉ Studio
    </div>
  );

  return (
    <div
      role={containerRole}
      aria-label={ariaLabel}
      className={`relative h-full w-full overflow-hidden bg-espresso-deep ${className}`}
    >
      <CanvasErrorBoundary
        title={errorTitle}
        description={errorDescription}
        fallback={errorFallback}
        onError={(error) => onBoundaryError?.(error)}
      >
        {isClient ? (
          <>
            <Canvas
              key={canvasKey}
              shadows={shadows}
              frameloop={frameloop}
              dpr={resolvedDpr}
              camera={resolvedCamera}
              gl={resolvedGl}
              onCreated={handleCreated}
              {...restCanvasProps}
            >
              <Suspense fallback={null}>{children}</Suspense>
            </Canvas>

            {contextLost ? (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 z-10 flex flex-col items-center justify-center border border-hairline-dark bg-espresso-deep/95 px-6 text-center text-ivory"
              >
                <p className="font-display text-2xl tracking-[0.04em] text-cream">
                  3D studio paused
                </p>
                <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-cream-muted">
                  The browser graphics context was interrupted. Waiting to
                  restore, or reload the view manually.
                </p>
                <button
                  type="button"
                  onClick={handleReloadCanvas}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center border border-cream/30 bg-espresso px-5 py-2.5 text-sm font-medium tracking-[0.03em] text-ivory transition-colors duration-200 hover:border-cream hover:bg-mocha focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
                >
                  Reload 3D View
                </button>
              </div>
            ) : null}
          </>
        ) : (
          staticPlaceholder
        )}
      </CanvasErrorBoundary>
    </div>
  );
}
