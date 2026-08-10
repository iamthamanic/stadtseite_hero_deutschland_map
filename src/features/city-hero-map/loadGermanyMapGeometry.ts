/**
 * Load + cache Germany SVG path geometry from public JSON (keeps client JS chunk small).
 * Location: src/features/city-hero-map/loadGermanyMapGeometry.ts
 */
"use client";

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import type { GeoProjection } from "d3-geo";
import {
  createPathGenerator,
  getMapProjection,
  resetProjectionCache,
} from "./mapProjection";

export type GermanyMapGeometry = {
  paths: string[];
  unitedPath: string;
  projection: GeoProjection;
};

type GeneratedMap = {
  type: "FeatureCollection";
  features: Feature<Polygon | MultiPolygon>[];
};

let cached: GermanyMapGeometry | null = null;
let inflight: Promise<GermanyMapGeometry> | null = null;

function buildFromGeo(geo: GeneratedMap): GermanyMapGeometry {
  if (!geo.features?.length) {
    return {
      paths: [],
      unitedPath: "",
      projection: getMapProjection(),
    };
  }
  resetProjectionCache();
  const fc = geo as FeatureCollection<Polygon | MultiPolygon>;
  const projection = getMapProjection(fc);
  const pathGen = createPathGenerator(projection);
  const paths = fc.features.map((f) => pathGen(f) ?? "").filter(Boolean);
  return {
    paths,
    unitedPath: paths.join(" "),
    projection,
  };
}

/** Sync peek — used so the first paint can skip the empty loading shell. */
export function peekGermanyMapGeometry(): GermanyMapGeometry | null {
  return cached;
}

/**
 * Fetch `/data/germany-map.generated.json` once; reuse for all map mounts.
 */
export function loadGermanyMapGeometry(): Promise<GermanyMapGeometry> {
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;

  inflight = fetch("/data/germany-map.generated.json")
    .then(async (res) => {
      if (!res.ok) throw new Error(`germany_map_${res.status}`);
      const geo = (await res.json()) as GeneratedMap;
      cached = buildFromGeo(geo);
      return cached;
    })
    .catch((err) => {
      inflight = null;
      throw err;
    });

  return inflight;
}

// Start download as soon as this module is evaluated (parallel to React hydration).
// Combined with the page `<link rel="preload">`, this usually fills the cache
// before GermanyMap's first paint — avoiding a blank map slot.
if (typeof window !== "undefined") {
  void loadGermanyMapGeometry().catch(() => {
    /* GermanyMap handles failure via useEffect */
  });
}
