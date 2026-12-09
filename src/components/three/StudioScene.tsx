"use client";

import { Float } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group } from "three";
import { CoffeeCupModel } from "@/components/three/CoffeeCupModel";
import { CoffeeStudioLighting } from "@/components/three/CoffeeStudioLighting";
import { FloatingBeans } from "@/components/three/FloatingBeans";
import { Steam } from "@/components/three/Steam";
import type { CupSizeId, DrinkModifications, IceLevel, MilkTypeId } from "@/types/customizer";
import type { CoffeeProduct } from "@/types/menu";

export interface StudioSceneProps {
  readonly product: CoffeeProduct;
  readonly recipe: DrinkModifications;
  readonly reducedMotion?: boolean;
  readonly interactive?: boolean;
}

/**
 * Live material preview for the selected recipe.
 *
 * The cup is the real `CoffeeCupModel` (shared, cached geometries, cached crema
 * textures) driven by the same modification state that prices the drink — so
 * the 3D preview can never disagree with the bag.
 */
export function StudioScene({
  product,
  recipe,
  reducedMotion = false,
  interactive = true,
}: StudioSceneProps) {
  const pivotRef = useRef<Group>(null);
  const viewCamera = useThree((state) => state.camera);
  const cameraRef = useRef(viewCamera);

  const isIced = recipe.ice !== "hot";
  const fillRatio =
    recipe.size === "piccolo" ? 0.78 : recipe.size === "grande" ? 0.88 : 0.84;

  useFrame((state, delta) => {
    const pivot = pivotRef.current;
    const damp = Math.min(delta, 0.05);

    if (pivot) {
      const baseRotation = reducedMotion ? 0 : state.clock.elapsedTime * 0.12;
      const targetRotation =
        baseRotation + (interactive ? state.pointer.x * 0.42 : 0);
      pivot.rotation.y = MathUtils.damp(
        pivot.rotation.y,
        targetRotation,
        2.2,
        damp,
      );
      pivot.rotation.x = MathUtils.damp(
        pivot.rotation.x,
        interactive ? -state.pointer.y * 0.12 + 0.03 : 0.03,
        2.2,
        damp,
      );
    }

    if (!reducedMotion) {
      const camera = cameraRef.current;
      camera.position.x = MathUtils.damp(
        camera.position.x,
        interactive ? state.pointer.x * 0.16 : 0,
        2,
        damp,
      );
      camera.position.y = MathUtils.damp(
        camera.position.y,
        1.02 + (interactive ? state.pointer.y * 0.08 : 0),
        2,
        damp,
      );
      camera.lookAt(0, 0.3, 0);
    }
  });

  return (
    <group>
      <CoffeeStudioLighting
        preset={isIced ? "dramatic" : "warm"}
        enableShadows
        showContactGround
        intensityMultiplier={1.05}
      />

      <group ref={pivotRef} position={[0, -0.08, 0]}>
        <Float
          speed={reducedMotion ? 0 : 1.4}
          rotationIntensity={reducedMotion ? 0 : 0.06}
          floatIntensity={reducedMotion ? 0 : 0.22}
          floatingRange={[-0.02, 0.03]}
        >
          <CoffeeCupModel
            coffeeBase={product.coffeeBaseStyle}
            milk={recipe.milk as MilkTypeId}
            size={recipe.size as CupSizeId}
            ice={recipe.ice as IceLevel}
            toppings={recipe.toppings}
            showSaucer={!isIced && recipe.size !== "grande"}
            autoRotate={false}
            scale={1}
          />
        </Float>

        {!isIced ? (
          <Steam
            position={[0, fillRatio * 0.62 + (recipe.size === "piccolo" ? 0.08 : 0.06), 0]}
            count={reducedMotion ? 5 : 9}
            height={1.35}
            spread={0.05}
            opacity={0.3}
            speed={reducedMotion ? 0 : 1}
          />
        ) : null}
      </group>

      <FloatingBeans
        count={8}
        radius={1.5}
        minY={-0.4}
        maxY={1.25}
        scale={0.06}
        interactive={false}
        speed={0.45}
      />

    </group>
  );
}
