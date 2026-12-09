"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type Texture,
} from "three";
import { createSteamTexture } from "@/components/three/geometry/bean";

export interface SteamProps {
  /** Base y position where the steam column starts. */
  readonly position?: readonly [number, number, number];
  readonly count?: number;
  readonly height?: number;
  readonly spread?: number;
  readonly opacity?: number;
  readonly speed?: number;
}

interface PuffState {
  readonly seed: number;
  readonly radius: number;
  readonly offset: number;
  readonly drift: number;
  readonly sway: number;
  readonly scale: number;
}

let cachedSteamTexture: Texture | null | undefined;

function getSteamTexture(): Texture | null {
  if (cachedSteamTexture === undefined) {
    cachedSteamTexture = createSteamTexture();
  }
  return cachedSteamTexture;
}

/**
 * Volumetric-impression steam built from additive billboard puffs.
 * No render targets, no per-frame allocations — just deterministic motion.
 */
export function Steam({
  position = [0, 0.68, 0],
  count = 9,
  height = 1.5,
  spread = 0.055,
  opacity = 0.3,
  speed = 1,
}: SteamProps) {
  const groupRef = useRef<Group>(null);
  const puffs = useRef<(Mesh | null)[]>([]);
  const texture = useMemo(() => getSteamTexture(), []);

  const states = useMemo<PuffState[]>(() => {
    return Array.from({ length: count }, (_, index) => {
      const seed = (index * 0.137 + 0.19) % 1;
      return {
        seed,
        radius: spread * (0.6 + seed * 1.5),
        offset: index / count,
        drift: 0.16 + seed * 0.3,
        sway: 0.5 + seed * 1.5,
        scale: 0.14 + seed * 0.12,
      };
    });
  }, [count, spread]);

  useLayoutEffect(() => {
    for (const puff of puffs.current) {
      if (puff) {
        puff.rotation.z = 0;
      }
    }
  }, []);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) {
      return;
    }

    const time = state.clock.elapsedTime * speed;
    const clampedDelta = Math.min(delta, 0.05);

    for (let index = 0; index < states.length; index += 1) {
      const puff = puffs.current[index];
      if (!puff) {
        continue;
      }

      const s = states[index];
      // Normalized lifetime in [0, 1)
      const life = (time * s.drift + s.offset) % 1;

      const y = life * height;
      const widen = 0.35 + life * 1.9;
      const x =
        Math.sin(time * s.sway + s.seed * 9) * spread * widen +
        Math.sin(life * 4.2 + s.seed * 5) * spread * 0.9;
      const z =
        Math.cos(time * s.sway * 0.7 + s.seed * 7) * spread * widen * 0.6;

      puff.position.set(x, y, z);

      const material = puff.material as MeshBasicMaterial;
      const fadeIn = Math.min(1, life / 0.16);
      const fadeOut = 1 - Math.pow(life, 1.35);
      material.opacity = Math.max(0, fadeIn * fadeOut * opacity * (1 - life * 0.35));

      const scale = s.scale * (0.65 + life * 2.1);
      puff.scale.set(scale * 0.86, scale * 1.55, scale);
      puff.rotation.z += clampedDelta * 0.12 * (s.seed > 0.5 ? 1 : -1);
    }
  });

  if (!texture) {
    return null;
  }

  return (
    <group ref={groupRef} position={[position[0], position[1], position[2]]}>
      {states.map((s, index) => (
        <mesh
          key={`steam-${index}`}
          ref={(node) => {
            puffs.current[index] = node;
          }}
          position={[0, s.offset * height, 0]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={texture}
            transparent
            opacity={0}
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
            color="#f3e7d6"
          />
        </mesh>
      ))}
    </group>
  );
}
