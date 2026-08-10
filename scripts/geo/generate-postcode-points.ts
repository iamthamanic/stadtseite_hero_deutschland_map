/**
 * Generate postcode-points via polylabel from yetzt TopoJSON (or seed fallback).
 * Location: scripts/geo/generate-postcode-points.ts
 */
import fs from "node:fs";
import path from "node:path";
import polylabel from "polylabel";
import { feature as topoFeature } from "topojson-client";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { selectPrimaryPolygon } from "../../src/lib/geo/polygonMath";
import { downloadPostcodes } from "./download-postcodes";
import {
  generatePostcodePointsFromSeed,
} from "./generate-city-index";
import { GENERATED, POSTCODE_RELEASE, PUBLIC_DATA, SEED } from "./paths";

type TopoJson = {
  type: "Topology";
  objects: Record<string, object>;
  arcs: unknown[];
};

function writePoints(data: Record<string, unknown>, metaExtra: Record<string, string>): void {
  const payload = {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: "yetzt/postleitzahlen",
      sourceVersion: POSTCODE_RELEASE,
      generatorVersion: "1",
      ...metaExtra,
    },
    data,
  };
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const text = `${JSON.stringify(payload)}\n`;
  fs.writeFileSync(path.join(GENERATED, "postcode-points.generated.json"), text);
  fs.writeFileSync(path.join(PUBLIC_DATA, "postcode-points.generated.json"), text);
}

function pointForGeometry(
  type: "Polygon" | "MultiPolygon",
  coordinates: number[][][] | number[][][][],
): [number, number] {
  const primary = selectPrimaryPolygon(type, coordinates);
  // polylabel expects [ring...] with [x,y]=[lng,lat]
  const result = polylabel(
    primary as [number, number][][],
    0.0001,
  ) as [number, number, number?];
  return [result[0], result[1]];
}

export async function generatePostcodePoints(opts?: {
  onlyPostcodes?: string[];
  allowSeedFallback?: boolean;
}): Promise<void> {
  const only = opts?.onlyPostcodes
    ? new Set(opts.onlyPostcodes)
    : null;

  try {
    const topoPath = await downloadPostcodes();
    const topo = JSON.parse(fs.readFileSync(topoPath, "utf8")) as TopoJson;
    const objectName = Object.keys(topo.objects)[0];
    if (!objectName) throw new Error("empty topojson objects");

    const fc = topoFeature(
      // topojson-client accepts Topology; runtime shape validated above
      topo as Parameters<typeof topoFeature>[0],
      topo.objects[objectName] as Parameters<typeof topoFeature>[1],
    ) as
      | FeatureCollection<Polygon | MultiPolygon>
      | Feature<Polygon | MultiPolygon>;

    const features =
      fc.type === "FeatureCollection" ? fc.features : [fc];

    const data: Record<string, unknown> = {};
    for (const f of features) {
      const props = f.properties ?? {};
      const rawPlz = String(
        props.postcode ??
          props.plz ??
          props.postal_code ??
          props.Postleitzahl ??
          props.id ??
          "",
      );
      const plz = rawPlz.padStart(5, "0");
      if (!/^\d{5}$/.test(plz)) continue;
      if (only && !only.has(plz)) continue;
      if (!f.geometry) continue;

      const [lng, lat] = pointForGeometry(
        f.geometry.type,
        f.geometry.coordinates,
      );
      data[plz] = {
        postcode: plz,
        lat,
        lng,
        source: "yetzt/postleitzahlen",
        sourceVersion: POSTCODE_RELEASE,
        method: "polylabel",
      };
    }

    if (Object.keys(data).length === 0) {
      throw new Error("no postcode points extracted");
    }

    // Merge seed for any requested PLZ missing from extract
    if (only) {
      const seed = JSON.parse(
        fs.readFileSync(path.join(SEED, "postcode-points.seed.json"), "utf8"),
      ) as { data: Record<string, unknown> };
      for (const plz of only) {
        if (!data[plz] && seed.data[plz]) data[plz] = seed.data[plz];
      }
    }

    writePoints(data, { method: "polylabel" });
    console.log(`postcode-points: ${Object.keys(data).length}`);
  } catch (e) {
    console.warn("polylabel generate failed, seed fallback:", e);
    if (opts?.allowSeedFallback === false) throw e;
    generatePostcodePointsFromSeed();
  }
}

/** Golden PLZs only — fast path for CI without full extract. */
export async function generateGoldenPostcodePoints(): Promise<void> {
  const seed = JSON.parse(
    fs.readFileSync(path.join(SEED, "cities.seed.json"), "utf8"),
  ) as { data: Record<string, { primaryPostcode: string }> };
  const plz = Object.values(seed.data).map((c) => c.primaryPostcode);
  await generatePostcodePoints({ onlyPostcodes: plz, allowSeedFallback: true });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const full = process.argv.includes("--full");
  (full ? generatePostcodePoints({ allowSeedFallback: true }) : generateGoldenPostcodePoints()).catch(
    (e) => {
      console.error(e);
      process.exit(1);
    },
  );
}
