/**
 * Fixed Mercator projection for Germany hero map. Not editable via Storyblok.
 * Location: src/features/city-hero-map/mapProjection.ts
 */
import { geoMercator, geoPath, type GeoProjection } from "d3-geo";
import type { GeoPermissibleObjects } from "d3-geo";

export const MAP_VIEWBOX = { width: 600, height: 720 } as const;

let cachedProjection: GeoProjection | null = null;

/**
 * Fit projection to Germany feature collection once; reuse for paths + markers.
 */
export function getMapProjection(
  fitObject?: GeoPermissibleObjects,
): GeoProjection {
  if (cachedProjection && !fitObject) return cachedProjection;

  const projection = geoMercator();
  if (fitObject) {
    // Padding so landmass + pin label/crest stay inside the clipped hero.
    projection.fitExtent(
      [
        [56, 56],
        [MAP_VIEWBOX.width - 56, MAP_VIEWBOX.height - 48],
      ],
      fitObject,
    );
    cachedProjection = projection;
  } else if (cachedProjection) {
    return cachedProjection;
  } else {
    // Default Germany-ish frame until geometry loads
    projection.center([10.4, 51.2]).scale(2800).translate([
      MAP_VIEWBOX.width / 2,
      MAP_VIEWBOX.height / 2,
    ]);
    cachedProjection = projection;
  }
  return projection;
}

export function resetProjectionCache(): void {
  cachedProjection = null;
}

export function projectLocation(
  longitude: number,
  latitude: number,
  projection?: GeoProjection,
): [number, number] {
  const proj = projection ?? getMapProjection();
  const point = proj([longitude, latitude]);
  if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) {
    throw new Error("MAP_PROJECTION_FAILED");
  }
  return [point[0], point[1]];
}

export function createPathGenerator(projection?: GeoProjection) {
  return geoPath(projection ?? getMapProjection());
}
