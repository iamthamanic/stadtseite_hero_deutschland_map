/**
 * Polygon helpers: area + MultiPolygon largest-component selection for polylabel.
 * Location: src/lib/geo/polygonMath.ts
 */

/** Ring area via shoelace (absolute), coordinates as [lng, lat][]. */
export function ringArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    sum += xj * yi - xi * yj;
  }
  return Math.abs(sum / 2);
}

export function polygonArea(polygon: number[][][]): number {
  if (polygon.length === 0) return 0;
  let area = ringArea(polygon[0]);
  for (let i = 1; i < polygon.length; i++) {
    area -= ringArea(polygon[i]);
  }
  return Math.abs(area);
}

/**
 * For MultiPolygon, return the largest polygon component (by area).
 */
export function selectPrimaryPolygon(
  type: "Polygon" | "MultiPolygon",
  coordinates: number[][][] | number[][][][],
): number[][][] {
  if (type === "Polygon") {
    return coordinates as number[][][];
  }
  const multi = coordinates as number[][][][];
  if (multi.length === 0) {
    throw new Error("POSTCODE_GEOMETRY_MISSING: empty MultiPolygon");
  }
  let best = multi[0];
  let bestArea = polygonArea(best);
  for (let i = 1; i < multi.length; i++) {
    const a = polygonArea(multi[i]);
    if (a > bestArea) {
      best = multi[i];
      bestArea = a;
    }
  }
  return best;
}
