"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group } from "three";
import { CoffeeCupModel } from "@/components/three/CoffeeCupModel";
import { CoffeeStudioLighting } from "@/components/three/CoffeeStudioLighting";
import { FloatingBeans } from "@/components/three/FloatingBeans";
import { Steam } from "@/components/three/Steam";
import type { CoffeeBaseId } from "@/types/customizer";

export interface HeroSceneProps {
  readonly coffeeBase?: CoffeeBaseId;
  readonly reducedMotion?: boolean;
  readonly interactive?: boolean;
}

/**
 * The hero's single composition: a stoneware cup on a saucer, suspended in a
 * warm void with beans in slow orbit and steam rising from the crema.
 *
 * Everything animates through transforms only — no geometry, texture or
 * material is allocated inside the frame loop.
 */
export function HeroScene({
  coffeeBase = "double-espresso",
  reducedMotion = false,
  interactive = true,
}: HeroSceneProps) {
  const rootRef = useRef<Group>(null);
  const cupPivot = useRef<Group>(null);
  const entrance = useRef(0);
  const parallax = useRef({ x: 0, y: 0 });
  const viewCamera = useThree((state) => state.camera);
  const cameraRef = useRef(viewCamera);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) {
      return;
    }

    const clampedDelta = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;

    // Entrance: camera dollies in and the composition settles.
    entrance.current = Math.min(1, entrance.current + clampedDelta * 0.62);
    const eased = 1 - Math.pow(1 - entrance.current, 4);

    // Pointer parallax with inertia.
    const targetX = interactive ? state.pointer.y * 0.075 : 0;
    const targetY = interactive ? state.pointer.x * 0.16 : 0;
    parallax.current.x = MathUtils.lerp(parallax.current.x, targetX, 0.045);
    parallax.current.y = MathUtils.lerp(parallax.current.y, targetY, 0.045);

    const breathe = reducedMotion ? 0 : Math.sin(elapsed * 0.42) * 0.012;

    root.rotation.x = parallax.current.x * 0.45 + (reducedMotion ? 0 : -0.02);
    root.rotation.y = parallax.current.y * 0.55;
    root.position.y =
      (1 - eased) * -0.34 + breathe + (reducedMotion ? 0 : Math.sin(elapsed * 0.31) * 0.008);

    const scale = 0.74 + eased * 0.13;
    root.scale.setScalar(scale);

    if (cupPivot.current) {
      cupPivot.current.rotation.y =
        (reducedMotion ? 0 : elapsed * 0.055) + parallax.current.y * 0.12;
      cupPivot.current.rotation.z = -parallax.current.x * 0.045;
    }

    if (!reducedMotion) {
      const camera = cameraRef.current;
      const targetCamX = state.pointer.x * 0.11;
      const targetCamY = 2.02 + state.pointer.y * 0.07;
      camera.position.x = MathUtils.lerp(camera.position.x, targetCamX, 0.035);
      camera.position.y = MathUtils.lerp(camera.position.y, targetCamY, 0.035);
      camera.lookAt(0, 0.2, 0);
    }
  });

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      <CoffeeStudioLighting
        preset="dramatic"
        enableShadows
        showContactGround
        intensityMultiplier={0.74}
      />

      <group ref={cupPivot} rotation={[0, -0.42, 0]}>
        <CoffeeCupModel
          coffeeBase={coffeeBase}
          milk="whole"
          size="regular"
          ice="hot"
          toppings={["cocoa-dust"]}
          showSaucer
          autoRotate={false}
          scale={1}
        />
      </group>

      <Steam
        position={[0, 0.72, 0]}
        count={13}
        height={1.9}
        spread={0.055}
        opacity={0.5}
        speed={reducedMotion ? 0 : 1}
      />

      <FloatingBeans
        count={16}
        radius={1.95}
        minY={0.24}
        maxY={1.85}
        scale={0.052}
        interactive={interactive && !reducedMotion}
      />
    </group>
  );
}
