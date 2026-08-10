/**
 * Validate generated geo datasets (blocking thresholds from PRD §36).
 * Location: scripts/geo/validate-geo-data.ts
 */
import fs from "node:fs";
import path from "node:path";
import { projectLocation, resetProjectionCache, getMapProjection } from "../../src/features/city-hero-map/mapProjection";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { GENERATED } from "./paths";

type CitiesFile = {
  data: Record<string, { ags: string; name: string; primaryPostcode: string }>;
};
type PointsFile = {
  data: Record<string, { postcode: string; lat: number; lng: number }>;
};

function fail(msg: string): never {
  console.error(`FAIL: ${msg}`);
  process.exit(1);
}

export function validateGeoData(): void {
  const citiesPath = path.join(GENERATED, "cities.generated.json");
  const pointsPath = path.join(GENERATED, "postcode-points.generated.json");
  const mapPath = path.join(GENERATED, "germany-map.generated.json");

  for (const p of [citiesPath, pointsPath, mapPath]) {
    if (!fs.existsSync(p)) fail(`missing ${p}`);
  }

  const cities = JSON.parse(fs.readFileSync(citiesPath, "utf8")) as CitiesFile;
  const points = JSON.parse(fs.readFileSync(pointsPath, "utf8")) as PointsFile;
  const map = JSON.parse(fs.readFileSync(mapPath, "utf8")) as FeatureCollection<
    Polygon | MultiPolygon
  >;

  if (!map.features?.length) fail("generated map geometry empty");

  const agsSeen = new Set<string>();
  for (const [ags, city] of Object.entries(cities.data)) {
    if (agsSeen.has(ags)) fail(`duplicate AGS ${ags}`);
    agsSeen.add(ags);
    if (!/^\d{5}$/.test(city.primaryPostcode)) {
      fail(`malformed postcode for ${city.name}: ${city.primaryPostcode}`);
    }
    const pt = points.data[city.primaryPostcode];
    if (!pt) fail(`postcode assigned but missing point: ${city.primaryPostcode} (${city.name})`);
    if (!Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) {
      fail(`invalid coordinate ${city.primaryPostcode}`);
    }
    if (pt.lat < -90 || pt.lat > 90 || pt.lng < -180 || pt.lng > 180) {
      fail(`coordinate out of range ${city.primaryPostcode}`);
    }
  }

  resetProjectionCache();
  getMapProjection(map);
  for (const city of Object.values(cities.data)) {
    const pt = points.data[city.primaryPostcode];
    try {
      const [x, y] = projectLocation(pt.lng, pt.lat);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        fail(`projection non-finite for ${city.name}`);
      }
    } catch {
      fail(`MAP_PROJECTION_FAILED for ${city.name}`);
    }
  }

  console.log(
    `OK: ${Object.keys(cities.data).length} cities, ${Object.keys(points.data).length} points, ${map.features.length} map features`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  validateGeoData();
}
