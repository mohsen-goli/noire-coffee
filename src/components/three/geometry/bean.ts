import { CanvasTexture, Color, SphereGeometry, SRGBColorSpace } from "three";

/**
 * Procedural coffee bean: an ellipsoid pinched at both ends with a gaussian
 * crease along the long axis on the front face. Built once per module and
 * shared by every instance so nothing is allocated per frame.
 */
export function createBeanGeometry(): SphereGeometry {
  const geometry = new SphereGeometry(1, 26, 18);
  const position = geometry.getAttribute("position");

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);

    // Base ellipsoid: long axis on x, flattened on z.
    let px = x * 1.0;
    let py = y * 0.64;
    let pz = z * 0.52;

    // Taper the tips so the silhouette reads bean-shaped, not spherical.
    const longitudinal = Math.abs(x);
    const taper = 1 - Math.pow(longitudinal, 3) * 0.22;
    py *= taper;
    pz *= taper;

    // Crease along the front face, deepest at the centre of the long axis.
    if (z > 0) {
      const across = Math.abs(py) / 0.64;
      const crease = Math.exp(-(across * across) / 0.05);
      const lengthFade = Math.exp(-(longitudinal * longitudinal) / 0.9);
      pz -= crease * lengthFade * 0.2;
      px *= 1 - crease * 0.04;
    }

    position.setXYZ(i, px, py, pz);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

let sharedBeanGeometry: SphereGeometry | null = null;

export function getSharedBeanGeometry(): SphereGeometry {
  if (!sharedBeanGeometry) {
    sharedBeanGeometry = createBeanGeometry();
  }
  return sharedBeanGeometry;
}

const BEAN_PALETTE = [
  "#3a2115",
  "#4a2b19",
  "#5b3520",
  "#6b4026",
  "#2c1911",
  "#7a4a2b",
] as const;

export function beanColor(index: number): Color {
  return new Color(BEAN_PALETTE[index % BEAN_PALETTE.length]);
}

/**
 * Soft volumetric-looking steam puff: a radial gradient modulated by low
 * frequency noise so puffs never read as flat discs.
 */
export function createSteamTexture(): CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  const image = ctx.createImageData(size, size);
  const data = image.data;

  // Deterministic value noise, no dependency required.
  const noiseAt = (x: number, y: number) => {
    const n =
      Math.sin(x * 0.091 + y * 0.063) * 0.5 +
      Math.sin(x * 0.213 - y * 0.157) * 0.28 +
      Math.sin(y * 0.371 + x * 0.129) * 0.14;
    return (n + 1) / 2;
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const distance = Math.sqrt(nx * nx + ny * ny);
      // Erode the edge with noise so the puff has a loose silhouette.
      const noise = noiseAt(x, y);
      const falloff = Math.max(0, 1 - distance * (1.02 + noise * 0.35));
      const alpha = Math.pow(falloff, 2.35) * (0.55 + noise * 0.45);

      const index = (y * size + x) * 4;
      data[index] = 255;
      data[index + 1] = 252;
      data[index + 2] = 246;
      data[index + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(image, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
