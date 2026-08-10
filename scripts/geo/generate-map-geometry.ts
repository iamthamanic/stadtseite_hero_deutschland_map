/**
 * Generate germany-map.generated.json from cached Bundesländer GeoJSON.
 * Interim source: isellsoap/deutschlandGeoJSON — replace with BKG VG250 for production.
 * Location: scripts/geo/generate-map-geometry.ts
 */
import fs from "node:fs";
import path from "node:path";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { CACHE, GENERATED, PUBLIC_DATA } from "./paths";

function simplifyRing(ring: number[][], step = 1): number[][] {
  if (step <= 1 || ring.length <= 40) return ring;
  const out: number[][] = [];
  for (let i = 0; i < ring.length; i += step) {
    out.push(ring[i]);
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    out.push([...first]);
  }
  return out;
}

export function generateMapGeometry(): void {
  const src = path.join(CACHE, "bundeslaender.geojson");
  if (!fs.existsSync(src)) {
    throw new Error(
      `Missing ${src}. Run download-bkg.ts / place bundeslaender.geojson in cache.`,
    );
  }

  const raw = JSON.parse(fs.readFileSync(src, "utf8")) as FeatureCollection<
    Polygon | MultiPolygon
  >;

  const features = raw.features.map((f, i) => {
    const props = f.properties ?? {};
    const id = String(props.id ?? props.NAME_1 ?? i);
    const name = String(props.name ?? props.NAME_1 ?? id);
    const geom = f.geometry;
    let coordinates: number[][][] | number[][][][];
    let type: "Polygon" | "MultiPolygon";

    if (geom.type === "Polygon") {
      type = "Polygon";
      coordinates = geom.coordinates.map((ring) => simplifyRing(ring, 1));
    } else {
      type = "MultiPolygon";
      coordinates = geom.coordinates.map((poly) =>
        poly.map((ring) => simplifyRing(ring, 1)),
      );
    }

    return {
      type: "Feature" as const,
      properties: { id, name },
      geometry: { type, coordinates },
    };
  });

  const out = {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: "isellsoap/deutschlandGeoJSON (interim)",
      sourceVersion: "bundeslaender-hoch",
      generatorVersion: "1",
      note: "Production must switch to BKG VG250 — see docs/GEO_DATA_SOURCES.md",
    },
    type: "FeatureCollection",
    features,
  };

  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const json = JSON.stringify(out);
  fs.writeFileSync(path.join(GENERATED, "germany-map.generated.json"), json);
  fs.writeFileSync(path.join(PUBLIC_DATA, "germany-map.generated.json"), json);
  console.log(`germany-map: ${features.length} features`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateMapGeometry();
}
