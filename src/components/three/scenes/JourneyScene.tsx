"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  CatmullRomCurve3,
  DoubleSide,
  ExtrudeGeometry,
  MathUtils,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from "three";
import { CoffeeCupModel } from "@/components/three/CoffeeCupModel";
import { CoffeeStudioLighting } from "@/components/three/CoffeeStudioLighting";
import { FloatingBeans } from "@/components/three/FloatingBeans";
import { Steam } from "@/components/three/Steam";
import { getSharedBeanGeometry } from "@/components/three/geometry/bean";

export type JourneyStageKey =
  | "harvest"
  | "roast"
  | "grind"
  | "extract"
  | "milk"
  | "cup";

const STAGE_INDEX: Record<JourneyStageKey, number> = {
  harvest: 0,
  roast: 1,
  grind: 2,
  extract: 3,
  milk: 4,
  cup: 5,
};

export interface JourneySceneProps {
  readonly stage: JourneyStageKey;
  readonly reducedMotion?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Procedural props                                                   */
/* ------------------------------------------------------------------ */

/** A ripe coffee cherry cluster: four ellipsoids on a stem. */
function CherryCluster() {
  const geometry = useMemo(() => getSharedBeanGeometry(), []);
  return (
    <group scale={0.78}>
      {[
        { p: [0, 0, 0], r: [0.2, 0.3, 0.1], c: "#8c1f27", s: 0.16 },
        { p: [0.19, 0.05, 0.03], r: [0.6, 0.9, 0.2], c: "#a02530", s: 0.15 },
        { p: [-0.17, 0.07, 0.05], r: [-0.4, 0.2, 0.5], c: "#7d1a22", s: 0.145 },
        { p: [0.02, 0.02, -0.17], r: [0.9, -0.3, 0.1], c: "#9a2430", s: 0.15 },
        { p: [0.01, 0.19, 0.02], r: [0.3, 0.6, 0.7], c: "#b03038", s: 0.14 },
      ].map((cherry, index) => (
        <mesh
          key={index}
          geometry={geometry}
          position={cherry.p as [number, number, number]}
          rotation={cherry.r as [number, number, number]}
          scale={[cherry.s * 1.18, cherry.s * 1.32, cherry.s * 1.5]}
        >
          <meshPhysicalMaterial
            color={cherry.c}
            roughness={0.28}
            metalness={0.02}
            clearcoat={0.9}
            clearcoatRoughness={0.22}
            sheen={0.6}
            sheenColor="#d86a55"
          />
        </mesh>
      ))}
      <mesh position={[-0.02, 0.3, 0]} rotation={[0, 0, 0.2]}>
        <cylinderGeometry args={[0.018, 0.026, 0.36, 8]} />
        <meshStandardMaterial color="#3f3320" roughness={0.85} />
      </mesh>
    </group>
  );
}

/** A green-coffee bean flat-lay ring, used behind the harvest stage. */
function BeanRing({
  count = 18,
  radius = 0.62,
  color = "#6b4026",
}: {
  count?: number;
  radius?: number;
  color?: string;
}) {
  const geometry = useMemo(() => getSharedBeanGeometry(), []);
  const rotation = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        return {
          position: [
            Math.cos(angle) * radius,
            Math.sin(angle) * radius * 0.42 - 0.55,
            Math.sin(angle * 2.3) * 0.22 + 0.1,
          ] as [number, number, number],
          rotation: [i * 0.9, i * 1.7, i * 0.4] as [number, number, number],
          scale: 0.036 + ((i * 7) % 5) * 0.006,
        };
      }),
    [count, radius],
  );

  return (
    <group>
      {rotation.map((bean, index) => (
        <mesh
          key={index}
          geometry={geometry}
          position={bean.position}
          rotation={bean.rotation}
          scale={bean.scale}
        >
          <meshStandardMaterial color={color} roughness={0.62} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

/** Roast drum silhouette with a rim-seam and a glowing port. */
function RoastDrum() {
  return (
    <group rotation={[0.18, -0.35, 0.16]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.86, 48, 1, false]} />
        <meshStandardMaterial
          color="#2a1a12"
          roughness={0.42}
          metalness={0.72}
        />
      </mesh>
      {[-0.43, 0.43].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.545, 0.545, 0.055, 48]} />
          <meshStandardMaterial
            color="#442a1c"
            roughness={0.3}
            metalness={0.85}
          />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 40]} />
        <meshStandardMaterial
          color="#c2703a"
          emissive="#c2703a"
          emissiveIntensity={2.4}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, 0.53]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.235, 44]} />
        <meshStandardMaterial color="#1a0f0a" roughness={0.4} metalness={0.8} side={DoubleSide} />
      </mesh>
    </group>
  );
}

/** Porter filter basket heaped with grounds. */
function Portafilter() {
  const mound = useMemo(() => {
    // A flat tamped bed: rises from the basket wall, plateaus, then falls to the
    // centre so the geometry reads as coffee rather than a bowl.
    const points: Vector2[] = [
      new Vector2(0, -0.055),
      new Vector2(0.09, -0.052),
      new Vector2(0.155, -0.044),
      new Vector2(0.196, -0.03),
      new Vector2(0.208, -0.014),
      new Vector2(0.2, -0.004),
      new Vector2(0.15, 0.0),
      new Vector2(0.08, 0.001),
      new Vector2(0, 0.001),
    ];
    return points;
  }, []);

  return (
    <group rotation={[0.42, 0, 0]}>
      {/* Brushed-steel filter basket */}
      <mesh position={[0, -0.11, 0]}>
        <cylinderGeometry args={[0.245, 0.2, 0.2, 56, 1, true]} />
        <meshStandardMaterial
          color="#c2c4c7"
          roughness={0.34}
          metalness={0.72}
          side={DoubleSide}
        />
      </mesh>
      {/* Basket rim */}
      <mesh position={[0, -0.011, 0]}>
        <torusGeometry args={[0.246, 0.011, 10, 56]} />
        <meshStandardMaterial color="#d3d5d8" roughness={0.28} metalness={0.8} />
      </mesh>
      {/* Ground coffee bed, heaped and levelled */}
      <mesh position={[0, -0.02, 0]}>
        <latheGeometry args={[mound, 56]} />
        <meshStandardMaterial color="#5a3a26" roughness={0.96} metalness={0.02} />
      </mesh>
      {/* Handle */}
      <mesh position={[0, -0.14, -0.4]} rotation={[Math.PI / 2.1, 0, 0]}>
        <boxGeometry args={[0.078, 0.54, 0.05]} />
        <meshStandardMaterial color="#2b1d15" roughness={0.52} metalness={0.08} />
      </mesh>
    </group>
  );
}

/**
 * Extraction: a bottomless portafilter above the cup with a continuous
 * espresso stream and a warm bloom of light behind it. The stream is generated
 * from the basket spout down to the cup rim so the two always connect visually.
 */
function Extraction() {
  const streamGeometry = useMemo(() => {
    const top = 0.3;
    const bottom = -0.16;
    const points = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      // Widen fractionally as the stream falls, as real espresso does.
      return new Vector3(
        Math.sin(t * 3.1) * 0.004 * (1 - t),
        top + (bottom - top) * t,
        Math.cos(t * 2.2) * 0.004 * (1 - t),
      );
    });
    return new TubeGeometry(new CatmullRomCurve3(points), 28, 0.0125, 8, false);
  }, []);

  return (
    <group>
      {/* Bottomless portafilter body */}
      <group position={[0, 0.42, 0]} scale={0.86}>
        <mesh>
          <cylinderGeometry args={[0.215, 0.175, 0.3, 48, 1, true]} />
          <meshStandardMaterial
            color="#9a9ca0"
            roughness={0.26}
            metalness={0.92}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.155, 0]}>
          <cylinderGeometry args={[0.175, 0.175, 0.012, 48]} />
          <meshStandardMaterial color="#6f7174" roughness={0.32} metalness={0.9} />
        </mesh>
        {/* Grounds bed */}
        <mesh position={[0, -0.148, 0]}>
          <cylinderGeometry args={[0.166, 0.166, 0.03, 48]} />
          <meshStandardMaterial color="#4a2f20" roughness={0.95} metalness={0.02} />
        </mesh>
        {/* Spout / basket nipple */}
        <mesh position={[0, -0.19, 0]}>
          <cylinderGeometry args={[0.032, 0.024, 0.07, 20]} />
          <meshStandardMaterial color="#8d8f93" roughness={0.28} metalness={0.92} />
        </mesh>
        {/* Handle */}
        <mesh position={[0, 0.06, -0.4]} rotation={[Math.PI / 2.1, 0, 0]}>
          <boxGeometry args={[0.08, 0.52, 0.052]} />
          <meshStandardMaterial color="#241811" roughness={0.52} metalness={0.08} />
        </mesh>
      </group>

      {/* Continuous extraction stream */}
      <mesh geometry={streamGeometry}>
        <meshStandardMaterial
          color="#54301b"
          roughness={0.18}
          metalness={0.16}
          emissive="#8a5424"
          emissiveIntensity={0.42}
        />
      </mesh>

      {/* Warm bloom of key light behind the pour */}
      <mesh position={[0, 0.12, -0.55]}>
        <circleGeometry args={[0.55, 40]} />
        <meshBasicMaterial
          color="#c07f42"
          transparent
          opacity={0.12}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* The receiving cup */}
      <group position={[0, -0.42, 0]}>
        <CoffeeCupModel
          coffeeBase="ristretto"
          milk="none"
          size="piccolo"
          ice="hot"
          showSaucer={false}
          scale={0.66}
        />
      </group>
    </group>
  );
}

/** Milk pitcher pouring a ribbon into the cup. */
function MilkPour() {
  const ribbon = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-0.02, 0.66);
    shape.bezierCurveTo(-0.06, 0.5, 0.07, 0.36, -0.01, 0.2);
    shape.lineTo(0.025, 0.2);
    shape.bezierCurveTo(0.1, 0.37, -0.03, 0.5, 0.012, 0.66);
    shape.closePath();

    return new ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.003,
      bevelSegments: 2,
    });
  }, []);

  return (
    <group>
      <mesh geometry={ribbon} position={[0, 0, 0.02]}>
        <meshPhysicalMaterial
          color="#f7ecda"
          roughness={0.2}
          metalness={0}
          clearcoat={0.6}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Pitcher */}
      <group position={[0.56, 0.98, 0.06]} rotation={[0, 0, -0.55]}>
        <mesh>
          <cylinderGeometry args={[0.19, 0.145, 0.34, 40, 1, false]} />
          <meshStandardMaterial
            color="#8e9093"
            roughness={0.28}
            metalness={0.9}
          />
        </mesh>
        <mesh position={[-0.19, 0.06, 0]} rotation={[0, 0, 0.55]}>
          <coneGeometry args={[0.07, 0.17, 24, 1, true]} />
          <meshStandardMaterial
            color="#9a9c9f"
            roughness={0.26}
            metalness={0.9}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0.2, 0.02, 0]} rotation={[0, 0, -0.2]}>
          <torusGeometry args={[0.1, 0.016, 10, 24, Math.PI * 1.1]} />
          <meshStandardMaterial color="#8e9093" roughness={0.3} metalness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Stage choreography                                                 */
/* ------------------------------------------------------------------ */

interface StagePose {
  readonly position: [number, number, number];
  readonly rotation: [number, number, number];
  readonly scale: number;
}

const STAGE_POSES: Record<JourneyStageKey, StagePose> = {
  harvest: { position: [0.4, 0.06, 0], rotation: [0.14, -0.38, 0], scale: 0.82 },
  roast: { position: [0.4, 0.14, 0], rotation: [0.16, -0.52, 0], scale: 0.92 },
  grind: { position: [0.4, 0.12, 0], rotation: [0.34, -0.3, 0], scale: 0.8 },
  extract: { position: [0.28, -0.02, 0], rotation: [0.02, -0.2, 0], scale: 0.74 },
  milk: { position: [0.36, -0.04, 0], rotation: [0.02, -0.06, 0], scale: 0.78 },
  cup: { position: [0.42, -0.02, 0], rotation: [0, 0.26, 0], scale: 0.72 },
};

interface MutableStagePose {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

function useStageTransition(target: JourneyStageKey) {
  const pose = useRef<MutableStagePose>({
    position: [...STAGE_POSES[target].position],
    rotation: [...STAGE_POSES[target].rotation],
    scale: STAGE_POSES[target].scale,
  });

  useFrame((_, delta) => {
    const damp3 = Math.min(delta, 0.05);
    const next = STAGE_POSES[target];
    pose.current.position[0] = MathUtils.damp(
      pose.current.position[0],
      next.position[0],
      3.4,
      damp3,
    );
    pose.current.position[1] = MathUtils.damp(
      pose.current.position[1],
      next.position[1],
      3.4,
      damp3,
    );
    pose.current.rotation[1] = MathUtils.damp(
      pose.current.rotation[1],
      next.rotation[1],
      3,
      damp3,
    );
    pose.current.scale = MathUtils.damp(
      pose.current.scale,
      next.scale,
      3,
      damp3,
    );
  });

  return pose;
}

/**
 * Only the active movement is mounted at full opacity. Previously-inactive
 * stages fade *out* over 220 ms and are unmounted once settled; the incoming
 * stage rises and fades in. This avoids the ghosted double-geometry that
 * transparent, depth-write-disabled cross-fades produce.
 */
function StageGroup({
  children,
  index,
  activeIndex,
  reducedMotion,
}: {
  children: React.ReactNode;
  index: number;
  activeIndex: number;
  reducedMotion: boolean;
}) {
  const isActive = index === activeIndex;
  const [mounted, setMounted] = useState(isActive);

  useEffect(() => {
    if (isActive) {
      // Deferred so the effect body never calls setState synchronously.
      const frame = window.requestAnimationFrame(() => setMounted(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const frame = window.requestAnimationFrame(() => {
      const timeout = window.setTimeout(() => setMounted(false), 180);
      return timeout;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isActive]);

  const groupRef = useRef<Group>(null);
  const opacity = useRef(0);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const damp = Math.min(delta, 0.05);
    opacity.current = MathUtils.damp(
      opacity.current,
      isActive ? 1 : 0,
      reducedMotion ? 14 : 9,
      damp,
    );

    group.visible = opacity.current > 0.01;
    if (!group.visible) return;

    const eased = opacity.current;
    group.scale.setScalar(
      MathUtils.damp(
        group.scale.x,
        isActive ? 1 : 0.94,
        6,
        damp,
      ),
    );
    group.position.y = (1 - eased) * (isActive ? 0.14 : -0.1) * 1.4;
    group.traverse((child: Object3D) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as
        | (MeshStandardMaterial & { __baseOpacity?: number })
        | undefined;
      if (!material) return;

      if (material.__baseOpacity === undefined) {
        material.__baseOpacity = material.opacity;
      }

      material.transparent = eased < 0.995;
      material.opacity = material.__baseOpacity * eased;
      material.depthWrite = eased > 0.72;
    });
  });

  if (!mounted) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {children}
    </group>
  );
}

/**
 * The pinned Bean-to-Cup scene. A single WebGL context drives all six
 * movements; only the active stage's props are visible at full opacity, and
 * the camera keeps a slow cinematic drift so the still frames never feel dead.
 */
export function JourneyScene({ stage, reducedMotion = false }: JourneySceneProps) {
  const activeIndex = STAGE_INDEX[stage];
  const pose = useStageTransition(stage);
  const contentRef = useRef<Group>(null);
  const viewCamera = useThree((state) => state.camera);
  const cameraRef = useRef(viewCamera);

  useLayoutEffect(() => {
    const camera = cameraRef.current;
    camera.position.set(0, 0.86, 2.72);
    camera.lookAt(0, 0.12, 0);
  }, []);

  useFrame((state) => {
    const content = contentRef.current;
    if (!content) return;

    content.position.x = MathUtils.damp(content.position.x, pose.current.position[0], 4, 0.016);
    content.position.y = MathUtils.damp(content.position.y, pose.current.position[1], 4, 0.016);
    content.rotation.y = MathUtils.damp(content.rotation.y, pose.current.rotation[1], 4, 0.016);
    content.scale.setScalar(
      MathUtils.damp(content.scale.x, pose.current.scale, 4, 0.016),
    );

    if (!reducedMotion) {
      const camera = cameraRef.current;
      const pointerX = state.pointer.x * 0.075;
      const pointerY = 0.9 + state.pointer.y * 0.06;
      camera.position.x = MathUtils.damp(camera.position.x, pointerX, 2.4, 0.016);
      camera.position.y = MathUtils.damp(camera.position.y, pointerY, 2.4, 0.016);
      camera.lookAt(0, 0.14, 0);
    }
  });

  const onCupStage = activeIndex >= 3;

  return (
    <group>
      <CoffeeStudioLighting
        preset={activeIndex <= 1 ? "warm" : "editorial"}
        enableShadows
        showContactGround={onCupStage}
        intensityMultiplier={activeIndex <= 2 ? 1.5 : 1.18}
      />

      <group ref={contentRef}>
        <StageGroup index={0} activeIndex={activeIndex} reducedMotion={reducedMotion}>
          <group position={[0, 0.18, 0]}>
            <CherryCluster />
            <BeanRing color="#3d2518" radius={0.8} />
            <FloatingBeans
              count={9}
              radius={1.15}
              minY={-0.55}
              maxY={0.95}
              scale={0.062}
              interactive={false}
              speed={0.55}
            />
          </group>
        </StageGroup>

        <StageGroup index={1} activeIndex={activeIndex} reducedMotion={reducedMotion}>
          <group position={[0, 0.14, 0]}>
            <RoastDrum />
            <FloatingBeans
              count={7}
              radius={1.05}
              minY={-0.6}
              maxY={0.8}
              scale={0.058}
              interactive={false}
              speed={0.4}
            />
          </group>
        </StageGroup>

        <StageGroup index={2} activeIndex={activeIndex} reducedMotion={reducedMotion}>
          <group position={[0, 0.16, 0]}>
            <Portafilter />
            <BeanRing color="#6b4429" radius={0.62} />
          </group>
        </StageGroup>

        <StageGroup index={3} activeIndex={activeIndex} reducedMotion={reducedMotion}>
          <group position={[0, 0.3, 0]}>
            <Extraction />
          </group>
        </StageGroup>

        <StageGroup index={4} activeIndex={activeIndex} reducedMotion={reducedMotion}>
          <group position={[0, -0.06, 0]}>
            <MilkPour />
            <CoffeeCupModel
              coffeeBase="double-espresso"
              milk="whole"
              size="regular"
              ice="hot"
              showSaucer={false}
              scale={0.95}
            />
            <Steam position={[0, 0.64, 0]} count={6} height={1.1} opacity={0.2} />
          </group>
        </StageGroup>

        <StageGroup index={5} activeIndex={activeIndex} reducedMotion={reducedMotion}>
          <group position={[0, -0.06, 0]}>
            <CoffeeCupModel
              coffeeBase="double-espresso"
              milk="whole"
              size="regular"
              ice="hot"
              toppings={["cocoa-dust"]}
              showSaucer
              scale={0.92}
            />
            <Steam
              position={[0, 0.72, 0]}
              count={11}
              height={1.7}
              spread={0.055}
              opacity={0.34}
              speed={reducedMotion ? 0 : 1}
            />
            <FloatingBeans
              count={6}
              radius={1.25}
              minY={-0.3}
              maxY={1.1}
              scale={0.07}
              interactive={false}
              speed={0.5}
            />
          </group>
        </StageGroup>
      </group>
    </group>
  );
}
