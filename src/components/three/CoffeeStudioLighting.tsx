"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export type StudioLightingPreset = "editorial" | "warm" | "dramatic";

export interface CoffeeStudioLightingProps {
  readonly preset?: StudioLightingPreset;
  readonly enableShadows?: boolean;
  readonly showContactGround?: boolean;
  readonly intensityMultiplier?: number;
}

interface LightingRigValues {
  readonly hemiIntensity: number;
  readonly keyIntensity: number;
  readonly fillIntensity: number;
  readonly rimIntensity: number;
  readonly envIntensity: number;
}

const PRESET_VALUES: Record<StudioLightingPreset, LightingRigValues> = {
  editorial: {
    hemiIntensity: 0.42,
    keyIntensity: 2.35,
    fillIntensity: 0.65,
    rimIntensity: 1.35,
    envIntensity: 0.55,
  },
  warm: {
    hemiIntensity: 0.48,
    keyIntensity: 2.55,
    fillIntensity: 0.78,
    rimIntensity: 1.15,
    envIntensity: 0.62,
  },
  dramatic: {
    hemiIntensity: 0.28,
    keyIntensity: 2.65,
    fillIntensity: 0.38,
    rimIntensity: 1.65,
    envIntensity: 0.45,
  },
};

/**
 * Lowest vessel/saucer contact plane sits at y = 0.0.
 * Place the directional shadow receiver strictly below y = 0.0 (-0.001) and the
 * radial contact shadow plane below that (-0.003) so opposing normals never
 * share coplanar depth values (preventing Z-fighting with the saucer foot or
 * between the two transparent shadow layers).
 */
const DIRECTIONAL_SHADOW_RECEIVER_Y = -0.001;
const RADIAL_CONTACT_SHADOW_Y = -0.003;

let sharedContactShadowTexture: CanvasTexture | null = null;

function getSharedContactShadowTexture(): CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }

  if (sharedContactShadowTexture) {
    return sharedContactShadowTexture;
  }

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return null;
  }

  const center = size / 2;
  const gradient = ctx.createRadialGradient(
    center,
    center,
    size * 0.05,
    center,
    center,
    size * 0.5,
  );
  gradient.addColorStop(0, "rgba(18, 10, 7, 0.78)");
  gradient.addColorStop(0.46, "rgba(27, 16, 12, 0.36)");
  gradient.addColorStop(1, "rgba(27, 16, 12, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;

  sharedContactShadowTexture = texture;
  return texture;
}

export function CoffeeStudioLighting({
  preset = "editorial",
  enableShadows = true,
  showContactGround = true,
  intensityMultiplier = 1,
}: CoffeeStudioLightingProps) {
  const rig = PRESET_VALUES[preset];

  const contactShadowTexture = useMemo(
    () => (showContactGround ? getSharedContactShadowTexture() : null),
    [showContactGround],
  );

  // Memoize Lightformer children so Drei's EnvironmentPortal does not re-bake
  // the 6-face cubemap on parent re-renders when frames={1}.
  const studioLightformers = useMemo(
    () => (
      <>
        {/* Overhead Ivory Softbox */}
        <Lightformer
          form="rect"
          intensity={1.45}
          color="#faf8f3"
          position={[0, 4.5, 1.2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6, 4, 1]}
        />
        {/* Warm Cream Left Key Card */}
        <Lightformer
          form="rect"
          intensity={1.05}
          color="#e8d8bf"
          position={[-4, 2.2, 2.5]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[3.5, 4, 1]}
        />
        {/* Amber Rim Strip */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#d9a973"
          position={[3.8, 2.4, -3]}
          rotation={[0, -Math.PI * 0.72, 0]}
          scale={[2.2, 4, 1]}
        />
        {/* Deep Espresso Bounce Floor */}
        <Lightformer
          form="ring"
          intensity={0.35}
          color="#2b1b14"
          position={[0, -2.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[8, 8, 1]}
        />
      </>
    ),
    [],
  );

  return (
    <>
      {/* Procedural offline studio softbox environment for ceramic & glass reflections */}
      <Environment
        resolution={64}
        frames={1}
        environmentIntensity={rig.envIntensity * intensityMultiplier}
      >
        {studioLightformers}
      </Environment>

      {/* Subtle chiaroscuro sky/ground ambient balance */}
      <hemisphereLight
        args={["#e8d8bf", "#1b100c", rig.hemiIntensity * intensityMultiplier]}
      />

      {/* Primary Warm Ivory Studio Key Light */}
      <directionalLight
        color="#faf0e0"
        position={[3.2, 4.4, 3.0]}
        intensity={rig.keyIntensity * intensityMultiplier}
        castShadow={enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Soft Cream Opposite Fill Light */}
      <directionalLight
        color="#e8d8bf"
        position={[-3.0, 2.0, 2.4]}
        intensity={rig.fillIntensity * intensityMultiplier}
      />

      {/* Warm Mocha Back/Rim Light for Chiaroscuro Silhouette */}
      <directionalLight
        color="#d9a973"
        position={[-1.8, 3.2, -3.4]}
        intensity={rig.rimIntensity * intensityMultiplier}
      />

      {showContactGround ? (
        <>
          {/* Soft Radial Contact Shadow Puddle (strictly below directional receiver) */}
          <mesh
            position={[0, RADIAL_CONTACT_SHADOW_Y, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={0}
          >
            <planeGeometry args={[2.3, 2.3]} />
            <meshBasicMaterial
              map={contactShadowTexture ?? undefined}
              color="#ffffff"
              transparent
              opacity={contactShadowTexture ? 0.72 : 0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Directional Shadow Receiver (offset below y = 0.0 to avoid coplanar Z-fighting) */}
          {enableShadows ? (
            <mesh
              position={[0, DIRECTIONAL_SHADOW_RECEIVER_Y, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
              renderOrder={1}
            >
              <planeGeometry args={[4.5, 4.5]} />
              <shadowMaterial
                transparent
                opacity={0.28}
                color="#1b100c"
                depthWrite={false}
              />
            </mesh>
          ) : null}
        </>
      ) : null}
    </>
  );
}
