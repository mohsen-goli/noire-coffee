"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, type Group, type Mesh } from "three";
import {
  beanColor,
  getSharedBeanGeometry,
} from "@/components/three/geometry/bean";

export interface FloatingBeansProps {
  readonly count?: number;
  /** Radius of the orbital volume. */
  readonly radius?: number;
  readonly minY?: number;
  readonly maxY?: number;
  readonly scale?: number;
  readonly speed?: number;
  readonly interactive?: boolean;
}

interface BeanSeed {
  readonly base: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly spin: readonly [number, number, number];
  readonly bob: number;
  readonly phase: number;
  readonly scale: number;
  readonly color: Color;
}

/**
 * Suspended coffee beans orbiting the hero cup. One shared geometry, one
 * material per bean (six flat colours), transform-only animation.
 */
export function FloatingBeans({
  count = 16,
  radius = 1.55,
  minY = -0.15,
  maxY = 1.35,
  scale = 0.085,
  speed = 1,
  interactive = true,
}: FloatingBeansProps) {
  const groupRef = useRef<Group>(null);
  const beans = useRef<(Mesh | null)[]>([]);

  const geometry = useMemo(() => getSharedBeanGeometry(), []);

  const seeds = useMemo<BeanSeed[]>(() => {
    const list: BeanSeed[] = [];
    // Deterministic golden-angle distribution keeps the cluster even.
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const angle = i * golden;
      const ringRadius = radius * (0.42 + Math.sqrt(t) * 0.72);
      const y = minY + (maxY - minY) * ((i * 0.618) % 1);

      list.push({
        base: [
          Math.cos(angle) * ringRadius,
          y,
          Math.sin(angle) * ringRadius * 0.72 - 0.25,
        ],
        rotation: [i * 0.7, i * 1.31, i * 0.43],
        spin: [
          0.12 + ((i * 7) % 5) * 0.05,
          0.16 + ((i * 3) % 4) * 0.06,
          0.08 + ((i * 5) % 3) * 0.04,
        ],
        bob: 0.055 + ((i * 11) % 7) * 0.012,
        phase: i * 0.83,
        scale: scale * (0.72 + ((i * 13) % 9) * 0.055),
        color: beanColor(i),
      });
    }

    return list;
  }, [count, radius, minY, maxY, scale]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) {
      return;
    }

    const elapsed = state.clock.elapsedTime * speed;
    const clampedDelta = Math.min(delta, 0.05);

    if (interactive) {
      // Gentle parallax against pointer; lerp for inertia.
      const targetX = state.pointer.y * 0.06;
      const targetY = state.pointer.x * 0.16;
      group.rotation.x += (targetX - group.rotation.x) * 0.04;
      group.rotation.y += (targetY + elapsed * 0.035 - group.rotation.y) * 0.03;
    } else {
      group.rotation.y = elapsed * 0.04;
    }

    for (let index = 0; index < seeds.length; index += 1) {
      const mesh = beans.current[index];
      if (!mesh) {
        continue;
      }
      const seed = seeds[index];
      mesh.position.set(
        seed.base[0] + Math.sin(elapsed * 0.5 + seed.phase) * 0.045,
        seed.base[1] + Math.sin(elapsed * 0.68 + seed.phase) * seed.bob,
        seed.base[2] + Math.cos(elapsed * 0.42 + seed.phase) * 0.045,
      );
      mesh.rotation.x = seed.rotation[0] + elapsed * seed.spin[0];
      mesh.rotation.y = seed.rotation[1] + elapsed * seed.spin[1];
      mesh.rotation.z = seed.rotation[2] + elapsed * seed.spin[2] * clampedDelta * 60 * 0.016;
    }
  });

  return (
    <group ref={groupRef}>
      {seeds.map((seed, index) => (
        <mesh
          key={`bean-${index}`}
          ref={(node) => {
            beans.current[index] = node;
          }}
          geometry={geometry}
          position={[seed.base[0], seed.base[1], seed.base[2]]}
          rotation={[seed.rotation[0], seed.rotation[1], seed.rotation[2]]}
          scale={seed.scale}
          castShadow={false}
        >
          <meshStandardMaterial
            color={seed.color}
            roughness={0.52}
            metalness={0.08}
          />
        </mesh>
      ))}
    </group>
  );
}
