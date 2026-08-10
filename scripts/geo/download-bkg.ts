/**
 * BKG VG250 download instructions / interim GeoJSON already in cache.
 * Location: scripts/geo/download-bkg.ts
 */
import fs from "node:fs";
import path from "node:path";
import { CACHE } from "./paths";

export async function downloadBkg(): Promise<void> {
  fs.mkdirSync(CACHE, { recursive: true });
  const target = path.join(CACHE, "bundeslaender.geojson");
  if (fs.existsSync(target)) {
    console.log(`BKG interim cache hit: ${target}`);
    return;
  }

  const url =
    "https://raw.githubusercontent.com/isellsoap/deutschlandGeoJSON/main/2_bundeslaender/2_hoch.geo.json";
  console.log(`Downloading interim Germany states: ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`bkg interim download failed ${res.status}`);
  fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  fs.writeFileSync(
    path.join(CACHE, "BKG_README.txt"),
    "Interim dataset. Replace with official BKG VG250 for production.\n",
  );
  console.log(`wrote ${target}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  downloadBkg().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
