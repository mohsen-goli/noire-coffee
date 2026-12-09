/**
 * Explicit manifest of committed photography.
 *
 * The editorial system is designed to run with a partial photo set: any path
 * missing from this list renders the art-directed typographic plate instead of
 * a broken image, and — importantly — the browser never issues a request that
 * would 404 in the console.
 *
 * When new photography lands in `public/images`, add its path here. Keep this
 * list in sync with the `imageSrc` values in `src/data/menu.ts` and
 * `src/data/origins.ts`.
 */
export const AVAILABLE_IMAGES: ReadonlySet<string> = new Set([
  // Drinks
  "/images/menu/noire-espresso.jpg",
  "/images/menu/velvet-ristretto.jpg",
  "/images/menu/flat-white-ivory.jpg",
  "/images/menu/mocha-nocturne.jpg",
  "/images/menu/eighteen-hour-cold-brew.jpg",
  "/images/menu/yuzu-espresso-tonic.jpg",
  // Origins
  "/images/origins/yirgacheffe.jpg",
  "/images/origins/huila.jpg",
  "/images/origins/antigua.jpg",
  "/images/origins/nyeri.jpg",
  // Pending commissions (map to an existing plate until delivered):
  //   /images/origins/brazil.jpg
  //   /images/origins/el-salvador.jpg
  //   /images/story/roastery.jpg
]);

export function isImageAvailable(src: string): boolean {
  return AVAILABLE_IMAGES.has(src);
}
