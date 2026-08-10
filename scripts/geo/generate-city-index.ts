/**
 * Build cities.generated.json from Destatis GV Auszug (or seed fallback).
 * Primary PLZ = Destatis Verwaltungssitz; if missing from postcode-points,
 * remap to nearest geometry PLZ using Destatis midpoint coordinates.
 * Location: scripts/geo/generate-city-index.ts
 */
import fs from "node:fs";
import path from "node:path";
import {
  destatisParsedPath,
  downloadDestatis,
} from "./download-destatis";
import { CACHE, GENERATED, PUBLIC_DATA, SEED } from "./paths";
import { stripMunicipalitySuffix } from "../../src/lib/geo/normalizeCityName";

type CityRecord = {
  ags: string;
  name: string;
  stateCode: string;
  primaryPostcode: string;
};

type DestatisGemeinde = {
  ags: string;
  name: string;
  stateCode: string;
  destatisPostcode: string | null;
  lat: number | null;
  lng: number | null;
};

type PointsFile = {
  data: Record<string, { postcode: string; lat: number; lng: number }>;
};

export type CityIndexRemap = {
  ags: string;
  name: string;
  destatisPostcode: string;
  remappedPostcode: string;
  distanceKm: number;
};

export type CityIndexBuildResult = {
  source: "destatis" | "seed";
  cities: Record<string, CityRecord>;
  remapped: CityIndexRemap[];
  skippedNoPostcode: number;
  skippedNoGeometry: number;
  sourceVersion: string;
};

function writeJson(name: string, payload: unknown): void {
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const text = `${JSON.stringify(payload, null, 2)}\n`;
  fs.writeFileSync(path.join(GENERATED, name), text);
  fs.writeFileSync(path.join(PUBLIC_DATA, name), text);
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function loadPostcodePoints(): PointsFile["data"] {
  const generated = path.join(GENERATED, "postcode-points.generated.json");
  const seed = path.join(SEED, "postcode-points.seed.json");
  const file = fs.existsSync(generated) ? generated : seed;
  if (!fs.existsSync(file)) return {};
  const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as PointsFile;
  return parsed.data ?? {};
}

function nearestPostcode(
  lat: number,
  lng: number,
  points: PointsFile["data"],
): { postcode: string; distanceKm: number } | null {
  let best: { postcode: string; distanceKm: number } | null = null;
  for (const [plz, pt] of Object.entries(points)) {
    if (!Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) continue;
    const distanceKm = haversineKm(lat, lng, pt.lat, pt.lng);
    if (!best || distanceKm < best.distanceKm) {
      best = { postcode: plz, distanceKm };
    }
  }
  return best;
}

function buildFromDestatis(
  gemeinden: DestatisGemeinde[],
  points: PointsFile["data"],
  sourceVersion: string,
): CityIndexBuildResult {
  const cities: Record<string, CityRecord> = {};
  const remapped: CityIndexRemap[] = [];
  let skippedNoPostcode = 0;
  let skippedNoGeometry = 0;

  for (const g of gemeinden) {
    if (!/^\d{8}$/.test(g.ags) || !g.name) continue;

    let primary = g.destatisPostcode;
    let usedRemap: CityIndexRemap | null = null;

    if (!primary || !/^\d{5}$/.test(primary)) {
      skippedNoPostcode += 1;
      continue;
    }

    if (!points[primary]) {
      if (
        typeof g.lat === "number" &&
        typeof g.lng === "number" &&
        Number.isFinite(g.lat) &&
        Number.isFinite(g.lng)
      ) {
        const near = nearestPostcode(g.lat, g.lng, points);
        if (near && near.distanceKm <= 25) {
          usedRemap = {
            ags: g.ags,
            name: g.name,
            destatisPostcode: primary,
            remappedPostcode: near.postcode,
            distanceKm: Number(near.distanceKm.toFixed(3)),
          };
          primary = near.postcode;
          remapped.push(usedRemap);
        } else {
          skippedNoGeometry += 1;
          continue;
        }
      } else {
        skippedNoGeometry += 1;
        continue;
      }
    }

    cities[g.ags] = {
      ags: g.ags,
      name: stripMunicipalitySuffix(g.name),
      stateCode: g.stateCode,
      primaryPostcode: primary,
    };
  }

  return {
    source: "destatis",
    cities,
    remapped,
    skippedNoPostcode,
    skippedNoGeometry,
    sourceVersion,
  };
}

function buildFromSeed(): CityIndexBuildResult {
  const seed = JSON.parse(
    fs.readFileSync(path.join(SEED, "cities.seed.json"), "utf8"),
  ) as {
    _meta: Record<string, string>;
    data: Record<string, CityRecord>;
  };
  return {
    source: "seed",
    cities: seed.data,
    remapped: [],
    skippedNoPostcode: 0,
    skippedNoGeometry: 0,
    sourceVersion: seed._meta.sourceVersion ?? "seed",
  };
}

export function buildCityIndex(): CityIndexBuildResult {
  downloadDestatis();
  const points = loadPostcodePoints();
  const parsedPath = destatisParsedPath();

  if (fs.existsSync(parsedPath)) {
    const parsed = JSON.parse(fs.readFileSync(parsedPath, "utf8")) as {
      sourceFile?: string;
      gemeinden: DestatisGemeinde[];
    };
    const version =
      parsed.sourceFile?.replace(/\.xlsx$/i, "") ?? "destatis-gv";
    return buildFromDestatis(parsed.gemeinden ?? [], points, version);
  }

  console.warn(
    "cities: Destatis cache missing — falling back to cities.seed.json",
  );
  return buildFromSeed();
}

export function generateCityIndex(): CityIndexBuildResult {
  const result = buildCityIndex();
  const remapPath = path.join(CACHE, "city-index-plz-remaps.json");
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(
    remapPath,
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: result.source,
        remappedCount: result.remapped.length,
        skippedNoPostcode: result.skippedNoPostcode,
        skippedNoGeometry: result.skippedNoGeometry,
        remapped: result.remapped,
      },
      null,
      2,
    )}\n`,
  );

  writeJson("cities.generated.json", {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: result.source === "destatis" ? "destatis-gv-auszug" : "seed",
      sourceVersion: result.sourceVersion,
      generatorVersion: "2",
      remappedPrimaryPostcodes: String(result.remapped.length),
      skippedNoPostcode: String(result.skippedNoPostcode),
      skippedNoGeometry: String(result.skippedNoGeometry),
      note:
        result.source === "destatis"
          ? "primaryPostcode = Destatis Verwaltungssitz; remapped when Sitz-PLZ absent from postcode-points"
          : "Replace with Destatis GV Auszug via npm run geo:generate",
    },
    data: result.cities,
  });

  console.log(
    `cities: ${Object.keys(result.cities).length} (${result.source}` +
      `; remapped ${result.remapped.length}; skipped no-PLZ ${result.skippedNoPostcode}; skipped no-geometry ${result.skippedNoGeometry})`,
  );
  return result;
}

export function generateCityAssets(): void {
  const existingPath = path.join(GENERATED, "city-assets.generated.json");
  if (fs.existsSync(existingPath)) {
    const existing = JSON.parse(fs.readFileSync(existingPath, "utf8")) as {
      data?: Record<string, { crest?: { available?: boolean } }>;
    };
    const hasCrests = Object.values(existing.data ?? {}).some(
      (e) => e.crest?.available,
    );
    if (hasCrests) {
      writeJson("city-assets.generated.json", {
        ...existing,
        _meta: {
          ...(typeof existing === "object" &&
          existing &&
          "_meta" in existing &&
          typeof (existing as { _meta: unknown })._meta === "object"
            ? (existing as { _meta: Record<string, string> })._meta
            : {}),
          generatedAt: new Date().toISOString(),
          preserved: "fetch-city-crests",
        },
      });
      console.log("city-assets: preserved existing crests");
      return;
    }
  }

  writeJson("city-assets.generated.json", {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: "curated",
      sourceVersion: "1",
      generatorVersion: "1",
      note: "Run npm run geo:crests to download Wappen",
    },
    data: {
      "11000000": {
        crest: { available: false },
      },
    },
  });
  console.log("city-assets: placeholder written (run geo:crests)");
}

export function generatePostcodePointsFromSeed(): void {
  const seed = JSON.parse(
    fs.readFileSync(path.join(SEED, "postcode-points.seed.json"), "utf8"),
  ) as {
    _meta: Record<string, string>;
    data: Record<string, unknown>;
  };
  writeJson("postcode-points.generated.json", {
    _meta: {
      ...seed._meta,
      generatedAt: new Date().toISOString(),
    },
    data: seed.data,
  });
  console.log(`postcode-points (seed): ${Object.keys(seed.data).length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateCityIndex();
  generateCityAssets();
  generatePostcodePointsFromSeed();
}
