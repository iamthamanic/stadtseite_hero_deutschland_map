/**
 * Build a compact PLZ → {lat,lng,name,ags,crestUrl} index for instant
 * client-side demo pin moves (no API round-trip).
 * Location: scripts/geo/generate-plz-demo-lookup.ts
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GENERATED, PUBLIC_DATA } from "./paths";

type PostcodePoint = { postcode: string; lat: number; lng: number };
type PointsFile = { data: Record<string, PostcodePoint> };
type LocalitiesFile = {
  data: Record<string, { name: string; ags?: string }>;
};
type AssetsFile = {
  data: Record<
    string,
    { crest?: { available?: boolean; src?: string; alt?: string } }
  >;
  _meta?: { byName?: Record<string, string> };
};

/** Packed row: [lat, lng, name, ags|null, crestUrl|null] */
export type PlzDemoLookupRow = [
  lat: number,
  lng: number,
  name: string,
  ags: string | null,
  crestUrl: string | null,
];

function normalizeName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
}

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(GENERATED, file), "utf8")) as T;
}

export function generatePlzDemoLookup(): void {
  const points = readJson<PointsFile>("postcode-points.generated.json").data;
  const localities = readJson<LocalitiesFile>(
    "plz-localities.generated.json",
  ).data;
  const assetsFile = readJson<AssetsFile>("city-assets.generated.json");
  const assets = assetsFile.data;

  const crestByName = new Map<string, string>();
  for (const [ags, asset] of Object.entries(assets)) {
    if (!asset.crest?.available || !asset.crest.src) continue;
    const alt = asset.crest.alt?.replace(/^Wappen\s+/i, "") ?? "";
    if (alt) crestByName.set(normalizeName(alt), asset.crest.src);
    crestByName.set(normalizeName(ags), asset.crest.src);
  }
  if (assetsFile._meta?.byName) {
    for (const [name, src] of Object.entries(assetsFile._meta.byName)) {
      crestByName.set(normalizeName(name), src);
    }
  }

  const data: Record<string, PlzDemoLookupRow> = {};
  for (const [plz, point] of Object.entries(points)) {
    if (!/^\d{5}$/.test(plz)) continue;
    const locality = localities[plz];
    const cityName = locality?.name ?? "";
    const ags = locality?.ags ?? null;

    let crestUrl: string | null = null;
    if (ags) {
      const asset = assets[ags];
      if (asset?.crest?.available && asset.crest.src) crestUrl = asset.crest.src;
    }
    if (!crestUrl && cityName) {
      crestUrl = crestByName.get(normalizeName(cityName)) ?? null;
    }

    data[plz] = [point.lat, point.lng, cityName, ags, crestUrl];
  }

  const out = {
    meta: {
      generatedAt: new Date().toISOString(),
      source: "postcode-points + plz-localities + city-assets",
      count: Object.keys(data).length,
      row: "[lat, lng, name, ags|null, crestUrl|null]",
    },
    data,
  };

  const text = `${JSON.stringify(out)}\n`;
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  fs.writeFileSync(path.join(GENERATED, "plz-demo-lookup.generated.json"), text);
  fs.writeFileSync(
    path.join(PUBLIC_DATA, "plz-demo-lookup.generated.json"),
    text,
  );
  console.log(`plz-demo-lookup: ${out.meta.count} PLZs`);
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  generatePlzDemoLookup();
}
