"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  type Group,
  LatheGeometry,
  NoColorSpace,
  RepeatWrapping,
  Shape,
  SplineCurve,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import {
  COFFEE_BASE_MAP,
  CUP_SIZE_MAP,
  ICE_MAP,
  MILK_MAP,
  TOPPING_MAP,
} from "@/data/customizerOptions";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type {
  CoffeeBaseId,
  CupSizeId,
  IceLevel,
  MilkTypeId,
  ToppingId,
} from "@/types/customizer";

export interface CoffeeCupModelProps {
  readonly coffeeBase?: CoffeeBaseId;
  readonly milk?: MilkTypeId;
  readonly size?: CupSizeId;
  readonly ice?: IceLevel;
  readonly toppings?: readonly ToppingId[];
  readonly showSaucer?: boolean;
  readonly autoRotate?: boolean;
  readonly rotationSpeed?: number;
  readonly position?: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly scale?: number;
}

const RADIAL_SEGMENTS = 64;
const SAUCER_WELL_Y = 0.038;
const MAX_IDLE_DYNAMIC_GEOMETRIES = 8;
const MAX_IDLE_CREMA_TEXTURES = 12;
const RENDER_PIN_MS = 2000;
const RELEASE_GRACE_MS = 50;

interface IceCubePlacement {
  readonly position: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly scale: number;
}

const ICE_CUBE_LAYOUT: readonly IceCubePlacement[] = [
  { position: [-0.075, 0.0, 0.06], rotation: [0.35, 0.4, 0.2], scale: 0.96 },
  { position: [0.08, -0.02, 0.04], rotation: [-0.25, 0.9, -0.3], scale: 0.9 },
  {
    position: [-0.02, -0.015, -0.085],
    rotation: [0.5, -0.5, 0.15],
    scale: 0.94,
  },
  { position: [0.05, 0.015, -0.065], rotation: [-0.4, 0.2, 0.45], scale: 0.86 },
  { position: [-0.11, -0.06, -0.02], rotation: [0.2, 0.7, -0.4], scale: 0.84 },
  { position: [0.1, -0.07, -0.01], rotation: [-0.3, -0.6, 0.3], scale: 0.88 },
  { position: [0.0, -0.08, 0.09], rotation: [0.45, 0.15, -0.25], scale: 0.85 },
  {
    position: [-0.04, -0.095, -0.09],
    rotation: [-0.2, 0.85, 0.35],
    scale: 0.82,
  },
];

interface RefCountedCacheEntry<T> {
  readonly key: string;
  readonly value: T;
  refCount: number;
  everRetained: boolean;
  disposed: boolean;
  lastUsed: number;
  pinnedUntil: number;
}

class RefCountedResourceCache<T> {
  private readonly entries = new Map<string, RefCountedCacheEntry<T>>();
  private readonly maxIdleEntries: number;
  private readonly disposeValue: (value: T) => void;
  private accessCounter = 0;
  private sweepTimer: ReturnType<typeof setTimeout> | null = null;
  private sweepDueAt = 0;

  public constructor(maxIdleEntries: number, disposeValue: (value: T) => void) {
    this.maxIdleEntries = maxIdleEntries;
    this.disposeValue = disposeValue;
  }

  public getOrCreate(key: string, factory: () => T): T {
    const existing = this.entries.get(key);
    const now = Date.now();

    if (existing && !existing.disposed) {
      existing.lastUsed = ++this.accessCounter;
      if (existing.refCount === 0) {
        existing.pinnedUntil = Math.max(
          existing.pinnedUntil,
          now + RENDER_PIN_MS,
        );
        this.scheduleNextNeededSweep(now);
      }
      return existing.value;
    }

    const entry: RefCountedCacheEntry<T> = {
      key,
      value: factory(),
      refCount: 0,
      everRetained: false,
      disposed: false,
      lastUsed: ++this.accessCounter,
      pinnedUntil: now + RENDER_PIN_MS,
    };
    this.entries.set(key, entry);
    this.scheduleNextNeededSweep(now);
    return entry.value;
  }

  public retain(key: string, factory: () => T): T {
    let entry = this.entries.get(key);
    if (!entry || entry.disposed) {
      entry = {
        key,
        value: factory(),
        refCount: 0,
        everRetained: true,
        disposed: false,
        lastUsed: ++this.accessCounter,
        pinnedUntil: 0,
      };
      this.entries.set(key, entry);
    }

    entry.refCount += 1;
    entry.everRetained = true;
    entry.pinnedUntil = 0;
    entry.lastUsed = ++this.accessCounter;
    return entry.value;
  }

  public release(key: string): void {
    const entry = this.entries.get(key);
    if (!entry || entry.disposed) {
      return;
    }

    entry.refCount = Math.max(0, entry.refCount - 1);
    if (entry.refCount > 0) {
      return;
    }

    const now = Date.now();
    entry.pinnedUntil = Math.max(entry.pinnedUntil, now + RELEASE_GRACE_MS);
    this.scheduleNextNeededSweep(now);
  }

  private scheduleSweep(delayMs: number): void {
    const clampedDelay = Math.max(0, delayMs);
    const targetAt = Date.now() + clampedDelay;

    if (this.sweepTimer !== null) {
      if (targetAt >= this.sweepDueAt) {
        return;
      }
      clearTimeout(this.sweepTimer);
    }

    this.sweepDueAt = targetAt;
    this.sweepTimer = setTimeout(() => {
      this.sweepTimer = null;
      this.sweepDueAt = 0;
      this.evictIdleEntries();
    }, clampedDelay);
  }

  private scheduleNextNeededSweep(now: number): void {
    let everRetainedIdleCount = 0;
    let earliestAbandonedPinAt = Infinity;
    let earliestRetainedPinAt = Infinity;

    for (const entry of this.entries.values()) {
      if (entry.disposed || entry.refCount > 0) {
        continue;
      }

      if (!entry.everRetained) {
        earliestAbandonedPinAt = Math.min(
          earliestAbandonedPinAt,
          entry.pinnedUntil,
        );
      } else {
        everRetainedIdleCount += 1;
        earliestRetainedPinAt = Math.min(
          earliestRetainedPinAt,
          entry.pinnedUntil,
        );
      }
    }

    let nextTargetAt = earliestAbandonedPinAt;
    if (everRetainedIdleCount > this.maxIdleEntries) {
      nextTargetAt = Math.min(nextTargetAt, earliestRetainedPinAt);
    }

    if (Number.isFinite(nextTargetAt)) {
      const delay = Math.max(RELEASE_GRACE_MS, nextTargetAt - now + 10);
      this.scheduleSweep(delay);
    }
  }

  private evictIdleEntries(): void {
    const now = Date.now();
    const unpinnedIdleEverRetained: RefCountedCacheEntry<T>[] = [];
    let totalEverRetainedIdle = 0;

    for (const entry of this.entries.values()) {
      if (entry.disposed || entry.refCount > 0) {
        continue;
      }

      // Evict unretained entries created by abandoned concurrent renders once their pin expires.
      if (!entry.everRetained) {
        if (now >= entry.pinnedUntil) {
          entry.disposed = true;
          this.entries.delete(entry.key);
          this.disposeValue(entry.value);
        }
        continue;
      }

      totalEverRetainedIdle += 1;
      if (now >= entry.pinnedUntil) {
        unpinnedIdleEverRetained.push(entry);
      }
    }

    const excessCount = totalEverRetainedIdle - this.maxIdleEntries;
    if (excessCount > 0 && unpinnedIdleEverRetained.length > 0) {
      unpinnedIdleEverRetained.sort((a, b) => a.lastUsed - b.lastUsed);
      const evictLimit = Math.min(excessCount, unpinnedIdleEverRetained.length);

      for (let i = 0; i < evictLimit; i += 1) {
        const victim = unpinnedIdleEverRetained[i];
        if (victim.refCount === 0 && !victim.disposed) {
          victim.disposed = true;
          this.entries.delete(victim.key);
          this.disposeValue(victim.value);
        }
      }
    }

    // If any abandoned-render entries or excess pinned idle entries remain,
    // guarantee a follow-up sweep when the earliest pin expires.
    this.scheduleNextNeededSweep(now);
  }
}

function useSharedCachedResource<T>(
  cache: RefCountedResourceCache<T>,
  key: string,
  factory: () => T,
): T {
  const [revision, bumpRevision] = useReducer((count: number) => count + 1, 0);

  const resource = useMemo(() => {
    void revision;
    return cache.getOrCreate(key, factory);
  }, [cache, key, factory, revision]);

  useEffect(() => {
    const retained = cache.retain(key, factory);
    if (retained !== resource) {
      bumpRevision();
    }
    return () => {
      cache.release(key);
    };
  }, [cache, key, factory, resource]);

  return resource;
}

const CERAMIC_INNER_CONTROL_POINTS: readonly [number, number][] = [
  [0.0, 0.058],
  [0.175, 0.064],
  [0.274, 0.14],
  [0.354, 0.335],
  [0.395, 0.54],
  [0.405, 0.655],
];

const CERAMIC_INNER_SPLINE = new SplineCurve(
  CERAMIC_INNER_CONTROL_POINTS.map(([r, y]) => new Vector2(r, y)),
);

const CERAMIC_INNER_WALL: readonly (readonly [number, number])[] =
  CERAMIC_INNER_SPLINE.getPoints(24).map((pt) => [pt.x, pt.y] as const);

const GLASS_INNER_WALL: readonly (readonly [number, number])[] = [
  [0.235, 0.092],
  [0.288, 0.42],
  [0.336, 0.925],
];

function interpolateProfileRadius(
  profile: readonly (readonly [number, number])[],
  targetY: number,
): number {
  if (targetY <= profile[0][1]) {
    return profile[0][0];
  }

  for (let i = 1; i < profile.length; i += 1) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    if (targetY <= y1) {
      const t = y1 === y0 ? 0 : (targetY - y0) / (y1 - y0);
      return r0 + (r1 - r0) * t;
    }
  }

  return profile[profile.length - 1][0];
}

function createSaucerGeometry(): LatheGeometry {
  const outerBelly = new SplineCurve([
    new Vector2(0.322, 0.0),
    new Vector2(0.475, 0.026),
    new Vector2(0.635, 0.072),
    new Vector2(0.695, 0.105),
  ]).getPoints(16);

  const innerBasin = new SplineCurve([
    new Vector2(0.654, 0.111),
    new Vector2(0.515, 0.074),
    new Vector2(0.355, 0.048),
    new Vector2(0.265, SAUCER_WELL_Y),
  ]).getPoints(16);

  const points: Vector2[] = [
    new Vector2(0, 0.014),
    new Vector2(0.245, 0.014),
    new Vector2(0.268, 0.0),
    ...outerBelly,
    new Vector2(0.698, 0.114),
    new Vector2(0.68, 0.119),
    ...innerBasin,
    new Vector2(0.18, SAUCER_WELL_Y),
    new Vector2(0, SAUCER_WELL_Y),
  ];

  const geometry = new LatheGeometry(points, RADIAL_SEGMENTS);
  geometry.normalizeNormals();
  return geometry;
}

function createCeramicBodyGeometry(): LatheGeometry {
  const outerWallPoints = new SplineCurve([
    new Vector2(0.26, 0.024),
    new Vector2(0.312, 0.115),
    new Vector2(0.386, 0.3),
    new Vector2(0.432, 0.51),
    new Vector2(0.446, 0.655),
  ]).getPoints(22);

  const rimPoints = [
    new Vector2(0.44, 0.678),
    new Vector2(0.422, 0.682),
    new Vector2(0.408, 0.668),
    new Vector2(0.405, 0.655),
  ];

  // Reverse inner spline so profile runs rim (0.655) -> inner center (0.058)
  const innerPoints = [...CERAMIC_INNER_SPLINE.getPoints(22)].reverse();

  const points: Vector2[] = [
    new Vector2(0, 0.012),
    new Vector2(0.214, 0.012),
    new Vector2(0.224, 0.0),
    new Vector2(0.25, 0.0),
    ...outerWallPoints,
    ...rimPoints,
    ...innerPoints.slice(1),
  ];

  const rimStartIndex = 4 + outerWallPoints.length;
  const geometry = new LatheGeometry(points, RADIAL_SEGMENTS);
  geometry.normalizeNormals();
  const uvAttr = geometry.getAttribute("uv");

  if (uvAttr) {
    for (let i = 0; i <= RADIAL_SEGMENTS; i += 1) {
      for (let j = 0; j < points.length; j += 1) {
        const vertexIndex = i * points.length + j;
        let vCoord: number;

        if (j <= 3) {
          vCoord = (j / 3) * 0.05;
        } else if (j < rimStartIndex) {
          const yNorm = Math.max(
            0,
            Math.min(1, (points[j].y - 0.024) / (0.655 - 0.024)),
          );
          vCoord = 0.05 + yNorm * 0.74;
        } else {
          vCoord = 0.85;
        }

        uvAttr.setY(vertexIndex, vCoord);
      }
    }
    uvAttr.needsUpdate = true;
  }

  return geometry;
}

function createSculptedHandleGeometry(): BufferGeometry {
  // Embedded safely inside the ceramic wall thickness:
  // Top wall at y=0.555: inner r=0.397, outer r=0.437 -> x=0.417
  // Bottom wall at y=0.190: inner r=0.296, outer r=0.343 -> x=0.320
  const curve = new CatmullRomCurve3([
    new Vector3(0.417, 0.555, 0),
    new Vector3(0.54, 0.578, 0),
    new Vector3(0.642, 0.455, 0),
    new Vector3(0.618, 0.305, 0),
    new Vector3(0.488, 0.212, 0),
    new Vector3(0.32, 0.19, 0),
  ]);

  const tubularSegments = 36;
  const radialSegments = 18;
  const ringVertexCount = radialSegments + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const binormal = new Vector3(0, 0, 1);
  const normal = new Vector3();
  const point = new Vector3();
  const vertex = new Vector3();

  interface RingFrame {
    readonly center: Vector3;
    readonly tangent: Vector3;
    readonly normal: Vector3;
    readonly rx: number;
    readonly rz: number;
  }

  const frames: RingFrame[] = [];

  for (let i = 0; i <= tubularSegments; i += 1) {
    const u = i / tubularSegments;
    curve.getPointAt(u, point);
    const tangent = curve.getTangentAt(u).normalize();
    normal.crossVectors(binormal, tangent).normalize();

    const endFlare =
      1 + 0.16 * Math.exp(-u * 9) + 0.12 * Math.exp(-(1 - u) * 9);
    const ribbonTaper = 1 - 0.1 * Math.sin(Math.PI * u);
    const rx = 0.022 * endFlare * ribbonTaper;
    const rz = 0.039 * endFlare * ribbonTaper;

    frames.push({
      center: point.clone(),
      tangent: tangent.clone(),
      normal: normal.clone(),
      rx,
      rz,
    });

    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      vertex
        .copy(point)
        .addScaledVector(normal, rx * cosT)
        .addScaledVector(binormal, rz * sinT);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(u, j / radialSegments);
    }
  }

  // Right-handed (N, B, T) -> (a, d, b) and (d, c, b) yield outward CCW triangles.
  for (let i = 0; i < tubularSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * ringVertexCount + j;
      const b = (i + 1) * ringVertexCount + j;
      const c = (i + 1) * ringVertexCount + (j + 1);
      const d = i * ringVertexCount + (j + 1);

      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  const sideVertexCount = positions.length / 3;

  // Closed end caps using separate vertices so cap normals stay crisp and flat.
  const addEndCap = (frame: RingFrame, flipNormal: boolean) => {
    const centerIndex = positions.length / 3;
    positions.push(frame.center.x, frame.center.y, frame.center.z);
    uvs.push(0.5, 0.5);

    const ringStart = positions.length / 3;
    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      vertex
        .copy(frame.center)
        .addScaledVector(frame.normal, frame.rx * Math.cos(theta))
        .addScaledVector(binormal, frame.rz * Math.sin(theta));
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(0.5 + 0.5 * Math.cos(theta), 0.5 + 0.5 * Math.sin(theta));
    }

    for (let j = 0; j < radialSegments; j += 1) {
      const v0 = ringStart + j;
      const v1 = ringStart + j + 1;
      if (flipNormal) {
        indices.push(centerIndex, v1, v0);
      } else {
        indices.push(centerIndex, v0, v1);
      }
    }
  };

  addEndCap(frames[0], true);
  addEndCap(frames[frames.length - 1], false);

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Weld seam normals across j = 0 and j = radialSegments on tube side rings
  const normalAttr = geometry.getAttribute("normal");
  if (normalAttr) {
    const n0 = new Vector3();
    const n1 = new Vector3();
    for (let i = 0; i <= tubularSegments; i += 1) {
      const idx0 = i * ringVertexCount;
      const idxLast = idx0 + radialSegments;
      if (idxLast < sideVertexCount) {
        n0.fromBufferAttribute(normalAttr, idx0);
        n1.fromBufferAttribute(normalAttr, idxLast);
        n0.add(n1).normalize();
        normalAttr.setXYZ(idx0, n0.x, n0.y, n0.z);
        normalAttr.setXYZ(idxLast, n0.x, n0.y, n0.z);
      }
    }
    normalAttr.needsUpdate = true;
  }

  return geometry;
}

function createGlassBodyGeometry(): LatheGeometry {
  const points = [
    new Vector2(0, 0.0),
    new Vector2(0.255, 0.0),
    new Vector2(0.272, 0.024),
    new Vector2(0.316, 0.42),
    new Vector2(0.366, 0.925),
    new Vector2(0.359, 0.942),
    new Vector2(0.342, 0.942),
    new Vector2(0.336, 0.925),
    new Vector2(0.288, 0.42),
    new Vector2(0.235, 0.092),
    new Vector2(0, 0.086),
  ];

  const geometry = new LatheGeometry(points, RADIAL_SEGMENTS);
  geometry.normalizeNormals();
  return geometry;
}

function createLiquidColumnGeometry(
  innerWall: readonly (readonly [number, number])[],
  bottomY: number,
  topY: number,
  inset = 0.004,
): LatheGeometry {
  const points: Vector2[] = [new Vector2(0, bottomY)];

  for (const [radius, y] of innerWall) {
    if (y > bottomY && y < topY) {
      points.push(new Vector2(Math.max(0.02, radius - inset), y));
    }
  }

  const topRadius = Math.max(
    0.04,
    interpolateProfileRadius(innerWall, topY) - inset,
  );
  points.push(new Vector2(topRadius, topY));
  points.push(new Vector2(0, topY));

  const geometry = new LatheGeometry(points, 48);
  geometry.normalizeNormals();
  return geometry;
}

function createLiquidSurfaceGeometry(surfaceRadius: number): LatheGeometry {
  // Ordered outer -> center (dx < 0) so LatheGeometry normals point upward (+Y).
  const r = surfaceRadius;
  const points = [
    new Vector2(r, 0.004),
    new Vector2(r * 0.92, 0.0012),
    new Vector2(r * 0.78, 0.0002),
    new Vector2(r * 0.4, 0),
    new Vector2(0, 0),
  ];

  const geometry = new LatheGeometry(points, 48);
  geometry.normalizeNormals();

  // Planar top-down UVs for undistorted circular latte art and crema mottling
  const posAttr = geometry.getAttribute("position");
  const uvAttr = geometry.getAttribute("uv");
  if (posAttr && uvAttr) {
    const invDiameter = 1 / (r * 2);
    for (let i = 0; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      uvAttr.setXY(i, 0.5 + x * invDiameter, 0.5 - z * invDiameter);
    }
    uvAttr.needsUpdate = true;
  }

  return geometry;
}

function createIceCubeGeometry(): ExtrudeGeometry {
  const half = 0.046;
  const r = 0.012;
  const shape = new Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.078,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geometry.center();
  return geometry;
}

function createCaramelDrizzleGeometry(surfaceRadius: number): TubeGeometry {
  const maxR = surfaceRadius * 0.72;
  const points: Vector3[] = [];
  const turns = 2.6;
  const steps = 42;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const radius = maxR * (0.14 + 0.86 * t);
    points.push(
      new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius),
    );
  }

  const curve = new CatmullRomCurve3(points);
  return new TubeGeometry(curve, 44, 0.007, 8, false);
}

function createFoamCrownGeometry(surfaceRadius: number): LatheGeometry {
  // Bottom center -> outer rim -> dome apex so all faces point outward (+Y top)
  const r = surfaceRadius * 0.94;
  const points = [
    new Vector2(0, -0.003),
    new Vector2(r, -0.003),
    new Vector2(r, 0.002),
    new Vector2(r * 0.84, 0.014),
    new Vector2(r * 0.54, 0.025),
    new Vector2(r * 0.24, 0.03),
    new Vector2(0, 0.031),
  ];

  const geometry = new LatheGeometry(points, 40);
  geometry.normalizeNormals();
  return geometry;
}

interface DynamicCupGeometries {
  readonly liquidColumn: LatheGeometry;
  readonly liquidSurface: LatheGeometry;
  readonly drizzle: TubeGeometry;
  readonly foamCrown: LatheGeometry;
}

function disposeDynamicCupGeometries(geometries: DynamicCupGeometries): void {
  geometries.liquidColumn.dispose();
  geometries.liquidSurface.dispose();
  geometries.drizzle.dispose();
  geometries.foamCrown.dispose();
}

interface StonewarePBRMaps {
  readonly map: CanvasTexture;
  readonly roughnessMap: CanvasTexture;
  readonly bumpMap: CanvasTexture;
}

function createCeramicPBRMaps(): StonewarePBRMaps | null {
  if (typeof document === "undefined") {
    return null;
  }

  const width = 512;
  const height = 512;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const albedoCtx = albedoCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (!albedoCtx || !roughCtx || !bumpCtx) {
    return null;
  }

  // In Three.js CanvasTexture (flipY=true), v=0 is bottom (y=height) and v=1 is top (y=0).
  // Lower raw stoneware foot spans v = 0..0.21 -> canvas y = height*0.79 .. height.
  const glazeLineY = height * 0.79;

  // Base glazed satin cream (upper cup & interior)
  albedoCtx.fillStyle = "#f3eadc";
  albedoCtx.fillRect(0, 0, width, height);

  // Subtle horizontal wheel-thrown glaze shimmer
  for (let row = 0; row < height; row += 4) {
    const shade = ((row * 17) % 9) - 4;
    albedoCtx.fillStyle = `rgba(232, 216, 191, ${0.05 + Math.abs(shade) * 0.008})`;
    albedoCtx.fillRect(0, row, width, 2);
  }

  // Raw speckled oatmeal stoneware lower skirt with organic hand-dipped wave
  albedoCtx.beginPath();
  albedoCtx.moveTo(0, height);
  albedoCtx.lineTo(0, glazeLineY);
  for (let x = 0; x <= width; x += 8) {
    const wave =
      Math.sin((x / width) * Math.PI * 4) * 5 +
      Math.cos((x / width) * Math.PI * 10) * 2.5;
    albedoCtx.lineTo(x, glazeLineY + wave);
  }
  albedoCtx.lineTo(width, height);
  albedoCtx.closePath();
  albedoCtx.fillStyle = "#cbb69d";
  albedoCtx.fill();

  // Roughness: glazed ~0.22 (56/255), raw stoneware ~0.84 (214/255)
  roughCtx.fillStyle = "rgb(56, 56, 56)";
  roughCtx.fillRect(0, 0, width, height);
  roughCtx.beginPath();
  roughCtx.moveTo(0, height);
  roughCtx.lineTo(0, glazeLineY);
  for (let x = 0; x <= width; x += 8) {
    const wave =
      Math.sin((x / width) * Math.PI * 4) * 5 +
      Math.cos((x / width) * Math.PI * 10) * 2.5;
    roughCtx.lineTo(x, glazeLineY + wave);
  }
  roughCtx.lineTo(width, height);
  roughCtx.closePath();
  roughCtx.fillStyle = "rgb(214, 214, 214)";
  roughCtx.fill();

  // Bump: smooth upper glaze (128), textured lower stoneware + wheel ribs
  bumpCtx.fillStyle = "rgb(128, 128, 128)";
  bumpCtx.fillRect(0, 0, width, height);
  for (let row = 0; row < height; row += 6) {
    bumpCtx.fillStyle =
      row % 12 === 0 ? "rgba(155, 155, 155, 0.25)" : "rgba(105, 105, 105, 0.2)";
    bumpCtx.fillRect(0, row, width, 2);
  }

  // Deterministic mineral stoneware flecks
  for (let i = 0; i < 480; i += 1) {
    const x = (i * 193 + 37) % width;
    const isLower = i % 3 !== 0;
    const y = isLower
      ? Math.floor(
          glazeLineY + 4 + ((i * 71) % Math.max(1, height - glazeLineY - 4)),
        )
      : (i * 109) % Math.floor(glazeLineY);
    const radius = isLower ? 1 + (i % 3) * 0.55 : 0.7 + (i % 2) * 0.4;

    albedoCtx.beginPath();
    albedoCtx.arc(x, y, radius, 0, Math.PI * 2);
    albedoCtx.fillStyle = isLower
      ? "rgba(92, 68, 48, 0.36)"
      : "rgba(164, 138, 110, 0.14)";
    albedoCtx.fill();

    if (isLower) {
      bumpCtx.beginPath();
      bumpCtx.arc(x, y, radius + 0.4, 0, Math.PI * 2);
      bumpCtx.fillStyle = i % 2 === 0 ? "rgb(172,172,172)" : "rgb(96,96,96)";
      bumpCtx.fill();
    }
  }

  const map = new CanvasTexture(albedoCanvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.needsUpdate = true;

  const roughnessMap = new CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = NoColorSpace;
  roughnessMap.wrapS = RepeatWrapping;
  roughnessMap.needsUpdate = true;

  const bumpMap = new CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = NoColorSpace;
  bumpMap.wrapS = RepeatWrapping;
  bumpMap.needsUpdate = true;

  return { map, roughnessMap, bumpMap };
}

interface CremaSurfaceTextures {
  readonly map: CanvasTexture;
  readonly roughnessMap: CanvasTexture;
  readonly bumpMap: CanvasTexture;
}

function disposeCremaSurfaceTextures(
  textures: CremaSurfaceTextures | null,
): void {
  if (!textures) {
    return;
  }
  textures.map.dispose();
  textures.roughnessMap.dispose();
  textures.bumpMap.dispose();
}

function createCremaSurfaceTextures(params: {
  readonly baseHex: string;
  readonly cremaHex: string;
  readonly milkTintHex: string;
  readonly cremaIntensity: number;
  readonly blendFactor: number;
  readonly foamThickness: number;
}): CremaSurfaceTextures | null {
  if (typeof document === "undefined") {
    return null;
  }

  const size = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (!ctx || !roughCtx || !bumpCtx) {
    return null;
  }

  const center = size / 2;
  const radius = size / 2;

  const liquidColor = new Color(params.baseHex);
  const cremaColor = new Color(params.cremaHex);
  const milkColor = new Color(params.milkTintHex);

  const mixedBody = liquidColor
    .clone()
    .lerp(milkColor, params.blendFactor * 0.58);
  const outerCrema = cremaColor
    .clone()
    .lerp(milkColor, params.blendFactor * 0.35);

  const radial = ctx.createRadialGradient(
    center,
    center,
    radius * 0.08,
    center,
    center,
    radius,
  );
  radial.addColorStop(0, `#${mixedBody.getHexString()}`);
  radial.addColorStop(
    0.7,
    `#${mixedBody.clone().lerp(outerCrema, 0.58).getHexString()}`,
  );
  radial.addColorStop(1, `#${outerCrema.getHexString()}`);

  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  // Glossy liquid outer rim vs velvety microfoam interior roughness
  const roughGrad = roughCtx.createRadialGradient(
    center,
    center,
    radius * 0.1,
    center,
    center,
    radius,
  );
  const coreRough = params.foamThickness > 0.15 ? 128 : 68;
  const rimRough = 48;
  roughGrad.addColorStop(0, `rgb(${coreRough},${coreRough},${coreRough})`);
  roughGrad.addColorStop(1, `rgb(${rimRough},${rimRough},${rimRough})`);
  roughCtx.fillStyle = roughGrad;
  roughCtx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = "rgb(128,128,128)";
  bumpCtx.fillRect(0, 0, size, size);

  // Subtle tiger-stripe crema mottling & micro-bubble relief
  for (let i = 0; i < 150; i += 1) {
    const angle = i * 2.39996;
    const dist = ((i * 37) % 100) / 100;
    const x = center + Math.cos(angle) * radius * 0.88 * Math.sqrt(dist);
    const y = center + Math.sin(angle) * radius * 0.88 * Math.sqrt(dist);
    const dotRadius = 2 + ((i * 13) % 9);

    ctx.beginPath();
    ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(198, 146, 96, ${0.05 * params.cremaIntensity})`
        : `rgba(38, 20, 13, ${0.045 * params.cremaIntensity})`;
    ctx.fill();

    if (i % 2 === 0) {
      bumpCtx.beginPath();
      bumpCtx.arc(x, y, Math.max(1, dotRadius * 0.22), 0, Math.PI * 2);
      bumpCtx.fillStyle = "rgba(148,148,148,0.16)";
      bumpCtx.fill();
    }
  }

  // Poured tulip latte art: stacked crescents of microfoam, feathered at the
  // edges and finished with a fine pour stem. Drawn into the same top-down
  // planar UV space as the crema so it stays circular at any camera angle.
  if (params.foamThickness > 0.15) {
    ctx.save();
    ctx.translate(center, center);

    const artAlpha = Math.min(0.94, 0.52 + params.foamThickness * 0.5);
    const foamColor = (alpha: number) =>
      `rgba(248, 240, 227, ${alpha.toFixed(3)})`;

    ctx.shadowColor = "rgba(248, 240, 227, 0.4)";
    ctx.shadowBlur = 4;

    const drawCrescent = (
      cy: number,
      halfWidth: number,
      depth: number,
      alpha: number,
    ) => {
      ctx.beginPath();
      ctx.moveTo(-halfWidth, cy);
      ctx.bezierCurveTo(
        -halfWidth * 0.92,
        cy + depth * 1.18,
        halfWidth * 0.92,
        cy + depth * 1.18,
        halfWidth,
        cy,
      );
      ctx.bezierCurveTo(
        halfWidth * 0.72,
        cy - depth * 0.36,
        -halfWidth * 0.72,
        cy - depth * 0.36,
        -halfWidth,
        cy,
      );
      ctx.closePath();
      ctx.fillStyle = foamColor(alpha);
      ctx.fill();
    };

    // Widest at the base, tapering to a heart at the top of the pour.
    const layers = [
      { cy: 74, width: 92, depth: 34, alpha: artAlpha * 0.95 },
      { cy: 22, width: 70, depth: 27, alpha: artAlpha * 0.9 },
      { cy: -22, width: 46, depth: 20, alpha: artAlpha * 0.86 },
    ];

    for (const layer of layers) {
      drawCrescent(layer.cy, layer.width, layer.depth, layer.alpha);
    }

    // Heart tip
    ctx.beginPath();
    ctx.moveTo(0, -98);
    ctx.bezierCurveTo(-24, -84, -24, -62, 0, -50);
    ctx.bezierCurveTo(24, -62, 24, -84, 0, -98);
    ctx.closePath();
    ctx.fillStyle = foamColor(artAlpha * 0.88);
    ctx.fill();

    // Pour stem: thin, low-contrast, slightly translucent
    ctx.shadowBlur = 0;
    ctx.strokeStyle = foamColor(artAlpha * 0.26);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -100);
    ctx.lineTo(0, 96);
    ctx.stroke();

    ctx.restore();
  }

  const map = new CanvasTexture(colorCanvas);
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;

  const roughnessMap = new CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = NoColorSpace;
  roughnessMap.needsUpdate = true;

  const bumpMap = new CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = NoColorSpace;
  bumpMap.needsUpdate = true;

  return { map, roughnessMap, bumpMap };
}

function createDustAlphaTexture(): CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return null;
  }

  ctx.clearRect(0, 0, size, size);
  const center = size / 2;

  // Deterministic pseudo-random so every instance draws the same dust.
  let seed = 20260309;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Fine cocoa powder: a soft central wash plus scattered flecks of mixed size,
  // densest at the centre and thinning toward the rim (as a real dusting falls).
  const wash = ctx.createRadialGradient(
    center,
    center,
    0,
    center,
    center,
    size * 0.46,
  );
  wash.addColorStop(0, "rgba(255,255,255,0.34)");
  wash.addColorStop(0.55, "rgba(255,255,255,0.18)");
  wash.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 260; i += 1) {
    const angle = rand() * Math.PI * 2;
    const norm = Math.sqrt(rand());
    const dist = norm * size * 0.44;
    const x = center + Math.cos(angle) * dist;
    const y = center + Math.sin(angle) * dist;
    const r = 0.7 + Math.pow(rand(), 2.2) * 4.2;
    const alpha = (1 - norm * 0.55) * (0.1 + rand() * 0.42);

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.fill();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

interface StaticVesselResources {
  readonly saucer: LatheGeometry;
  readonly ceramicBody: LatheGeometry;
  readonly handle: BufferGeometry;
  readonly glassBody: LatheGeometry;
  readonly iceCube: ExtrudeGeometry;
  readonly ceramicPBR: StonewarePBRMaps | null;
  readonly dustAlphaTexture: CanvasTexture | null;
}

let sharedStaticVesselResources: StaticVesselResources | null = null;

function getSharedStaticVesselResources(): StaticVesselResources {
  if (!sharedStaticVesselResources) {
    sharedStaticVesselResources = {
      saucer: createSaucerGeometry(),
      ceramicBody: createCeramicBodyGeometry(),
      handle: createSculptedHandleGeometry(),
      glassBody: createGlassBodyGeometry(),
      iceCube: createIceCubeGeometry(),
      ceramicPBR: createCeramicPBRMaps(),
      dustAlphaTexture: createDustAlphaTexture(),
    };
  }
  return sharedStaticVesselResources;
}

const dynamicGeometriesCache =
  new RefCountedResourceCache<DynamicCupGeometries>(
    MAX_IDLE_DYNAMIC_GEOMETRIES,
    disposeDynamicCupGeometries,
  );

const cremaSurfaceCache =
  new RefCountedResourceCache<CremaSurfaceTextures | null>(
    MAX_IDLE_CREMA_TEXTURES,
    disposeCremaSurfaceTextures,
  );

export function CoffeeCupModel({
  coffeeBase = "double-espresso",
  milk = "whole",
  size = "regular",
  ice = "hot",
  toppings = [],
  showSaucer = true,
  autoRotate = false,
  rotationSpeed = 0.18,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: CoffeeCupModelProps) {
  const rootRef = useRef<Group>(null);
  const reducedMotion = useReducedMotion();

  const baseOption = COFFEE_BASE_MAP[coffeeBase];
  const milkOption = MILK_MAP[milk];
  const sizeOption = CUP_SIZE_MAP[size];
  const iceOption = ICE_MAP[ice];

  const isCeramic = iceOption.visual.vesselType === "ceramic";
  const renderSaucer = isCeramic && showSaucer;
  const cupScale = sizeOption.visual.cupScale;
  const fillRatio = sizeOption.visual.fillRatio;

  const cupYOffset = renderSaucer ? SAUCER_WELL_Y : 0;
  const liquidBottomY = isCeramic ? 0.064 : 0.092;
  const liquidMaxY = isCeramic ? 0.652 : 0.91;
  const liquidTopY = liquidBottomY + (liquidMaxY - liquidBottomY) * fillRatio;

  const liquidSurfaceRadius = useMemo(() => {
    const wall = isCeramic ? CERAMIC_INNER_WALL : GLASS_INNER_WALL;
    return Math.max(0.05, interpolateProfileRadius(wall, liquidTopY) - 0.004);
  }, [isCeramic, liquidTopY]);

  const liquidHexColor = useMemo(() => {
    const base = new Color(baseOption.visual.liquidHex);
    const tint = new Color(milkOption.visual.tintHex);
    return `#${base.lerp(tint, milkOption.visual.blendFactor * 0.65).getHexString()}`;
  }, [
    baseOption.visual.liquidHex,
    milkOption.visual.tintHex,
    milkOption.visual.blendFactor,
  ]);

  const staticResources = useMemo(() => getSharedStaticVesselResources(), []);

  const dynamicKey = `${isCeramic ? "ceramic" : "glass"}:${fillRatio.toFixed(4)}`;
  const createDynamicGeometries = useCallback((): DynamicCupGeometries => {
    const wall = isCeramic ? CERAMIC_INNER_WALL : GLASS_INNER_WALL;
    return {
      liquidColumn: createLiquidColumnGeometry(wall, liquidBottomY, liquidTopY),
      liquidSurface: createLiquidSurfaceGeometry(liquidSurfaceRadius),
      drizzle: createCaramelDrizzleGeometry(liquidSurfaceRadius),
      foamCrown: createFoamCrownGeometry(liquidSurfaceRadius),
    };
  }, [isCeramic, liquidBottomY, liquidTopY, liquidSurfaceRadius]);

  const dynamicGeometries = useSharedCachedResource(
    dynamicGeometriesCache,
    dynamicKey,
    createDynamicGeometries,
  );

  const cremaKey = [
    baseOption.visual.liquidHex,
    baseOption.visual.cremaHex,
    milkOption.visual.tintHex,
    baseOption.visual.cremaIntensity.toFixed(2),
    milkOption.visual.blendFactor.toFixed(2),
    milkOption.visual.foamThickness.toFixed(2),
  ].join("|");

  const createCremaTextures = useCallback(
    () =>
      createCremaSurfaceTextures({
        baseHex: baseOption.visual.liquidHex,
        cremaHex: baseOption.visual.cremaHex,
        milkTintHex: milkOption.visual.tintHex,
        cremaIntensity: baseOption.visual.cremaIntensity,
        blendFactor: milkOption.visual.blendFactor,
        foamThickness: milkOption.visual.foamThickness,
      }),
    [
      baseOption.visual.liquidHex,
      baseOption.visual.cremaHex,
      baseOption.visual.cremaIntensity,
      milkOption.visual.tintHex,
      milkOption.visual.blendFactor,
      milkOption.visual.foamThickness,
    ],
  );

  const surfaceTextures = useSharedCachedResource(
    cremaSurfaceCache,
    cremaKey,
    createCremaTextures,
  );

  useFrame((_, delta) => {
    if (!autoRotate || reducedMotion || !rootRef.current) {
      return;
    }
    rootRef.current.rotation.y += delta * rotationSpeed;
  });

  const activeToppings = useMemo(
    () => toppings.map((id) => TOPPING_MAP[id]).filter(Boolean),
    [toppings],
  );

  const visibleIceCubes = useMemo(
    () => ICE_CUBE_LAYOUT.slice(0, iceOption.visual.iceCubeCount),
    [iceOption.visual.iceCubeCount],
  );

  const dustToppings = activeToppings.filter(
    (t) => t.visual.layerStyle === "dust",
  );
  const drizzleToppings = activeToppings.filter(
    (t) => t.visual.layerStyle === "drizzle",
  );
  const foamToppings = activeToppings.filter(
    (t) => t.visual.layerStyle === "foam",
  );

  const foamCrownOffset =
    foamToppings.length > 0 ? 0.034 + (foamToppings.length - 1) * 0.008 : 0;

  return (
    <group
      ref={rootRef}
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      scale={scale * cupScale}
    >
      {/* Porcelain Saucer (ceramic vessels only) */}
      {renderSaucer ? (
        <mesh geometry={staticResources.saucer} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#ede3d2"
            roughness={0.25}
            metalness={0.02}
            clearcoat={0.55}
            clearcoatRoughness={0.18}
          />
        </mesh>
      ) : null}

      {/* Vessel Group */}
      <group position={[0, cupYOffset, 0]}>
        {isCeramic ? (
          <>
            {/* Unified Artisanal Two-Tone Stoneware Cup */}
            <mesh
              geometry={staticResources.ceramicBody}
              castShadow
              receiveShadow
            >
              <meshPhysicalMaterial
                map={staticResources.ceramicPBR?.map ?? undefined}
                roughnessMap={
                  staticResources.ceramicPBR?.roughnessMap ?? undefined
                }
                bumpMap={staticResources.ceramicPBR?.bumpMap ?? undefined}
                bumpScale={0.0025}
                color={staticResources.ceramicPBR ? "#e8dfcf" : "#dccbb1"}
                roughness={staticResources.ceramicPBR ? 1 : 0.42}
                metalness={0.02}
                clearcoat={0.4}
                clearcoatRoughness={0.24}
              />
            </mesh>

            {/* Watertight Sculpted Ear Handle */}
            <mesh geometry={staticResources.handle} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#e9dcc7"
                roughness={0.32}
                metalness={0.02}
                clearcoat={0.55}
                clearcoatRoughness={0.16}
              />
            </mesh>
          </>
        ) : (
          /* Chilled Specialty Glass Vessel */
          <mesh geometry={staticResources.glassBody} renderOrder={5} castShadow>
            <meshPhysicalMaterial
              color="#faf8f3"
              transparent
              opacity={0.28}
              roughness={0.07}
              metalness={0.04}
              ior={1.5}
              reflectivity={0.9}
              clearcoat={1}
              clearcoatRoughness={0.05}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Liquid Column */}
        <mesh
          geometry={dynamicGeometries.liquidColumn}
          renderOrder={2}
          receiveShadow
        >
          <meshStandardMaterial
            color={liquidHexColor}
            roughness={0.18}
            metalness={0.02}
            transparent={!isCeramic && milk === "none"}
            opacity={!isCeramic && milk === "none" ? 0.92 : 1}
          />
        </mesh>

        {/* Meniscus Crema / Microfoam Surface */}
        <mesh
          geometry={dynamicGeometries.liquidSurface}
          position={[0, liquidTopY + 0.0005, 0]}
          renderOrder={3}
          receiveShadow
        >
          <meshStandardMaterial
            map={surfaceTextures?.map ?? undefined}
            roughnessMap={surfaceTextures?.roughnessMap ?? undefined}
            bumpMap={surfaceTextures?.bumpMap ?? undefined}
            bumpScale={0.0014}
            color={surfaceTextures ? "#ffffff" : liquidHexColor}
            roughness={surfaceTextures ? 1 : milk === "none" ? 0.24 : 0.46}
            metalness={0.02}
          />
        </mesh>

        {/* Ice Cubes (iced vessels only) */}
        {visibleIceCubes.map((cube, index) => (
          <mesh
            key={`ice-cube-${index}`}
            geometry={staticResources.iceCube}
            position={[
              cube.position[0],
              liquidTopY - 0.03 + cube.position[1],
              cube.position[2],
            ]}
            rotation={[cube.rotation[0], cube.rotation[1], cube.rotation[2]]}
            scale={cube.scale}
            renderOrder={3}
          >
            <meshPhysicalMaterial
              color="#faf8f3"
              transparent
              opacity={0.56}
              roughness={0.12}
              metalness={0.02}
              clearcoat={0.95}
              clearcoatRoughness={0.08}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Foam Toppings */}
        {foamToppings.map((topping, index) => (
          <mesh
            key={topping.id}
            geometry={dynamicGeometries.foamCrown}
            position={[0, liquidTopY + 0.004 + index * 0.008, 0]}
            renderOrder={4}
            receiveShadow
          >
            <meshStandardMaterial
              color={topping.visual.colorHex}
              roughness={0.58}
              metalness={0.01}
            />
          </mesh>
        ))}

        {/* Drizzle Toppings */}
        {drizzleToppings.map((topping, index) => (
          <mesh
            key={topping.id}
            geometry={dynamicGeometries.drizzle}
            position={[
              0,
              liquidTopY + 0.007 + foamCrownOffset + index * 0.003,
              0,
            ]}
            renderOrder={4}
          >
            <meshPhysicalMaterial
              color={topping.visual.colorHex}
              roughness={0.18}
              metalness={0.02}
              clearcoat={0.85}
              clearcoatRoughness={0.12}
            />
          </mesh>
        ))}

        {/* Dust Toppings */}
        {dustToppings.map((topping, index) => (
          <mesh
            key={topping.id}
            position={[
              0,
              liquidTopY + 0.0055 + foamCrownOffset + index * 0.002,
              0,
            ]}
            rotation={[-Math.PI / 2, 0, index * 0.9]}
            renderOrder={4}
          >
            <circleGeometry args={[liquidSurfaceRadius * 0.82, 48]} />
            <meshStandardMaterial
              color={topping.visual.colorHex}
              alphaMap={staticResources.dustAlphaTexture ?? undefined}
              transparent
              opacity={0.62}
              roughness={0.9}
              metalness={0}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
              side={DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
