/**
 * Download yetzt/postleitzahlen TopoJSON (brotli) into cache.
 * Location: scripts/geo/download-postcodes.ts
 */
import fs from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { CACHE, POSTCODE_RELEASE, POSTCODE_URL } from "./paths";

export async function downloadPostcodes(): Promise<string> {
  fs.mkdirSync(CACHE, { recursive: true });
  const brPath = path.join(CACHE, `postleitzahlen-${POSTCODE_RELEASE}.topojson.br`);
  const outPath = path.join(CACHE, `postleitzahlen-${POSTCODE_RELEASE}.topojson`);

  if (fs.existsSync(outPath)) {
    console.log(`postcodes cache hit: ${outPath}`);
    return outPath;
  }

  console.log(`Downloading ${POSTCODE_URL} …`);
  const res = await fetch(POSTCODE_URL);
  if (!res.ok) {
    throw new Error(`download failed ${res.status} ${POSTCODE_URL}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(brPath, buf);
  const decompressed = brotliDecompressSync(buf);
  fs.writeFileSync(outPath, decompressed);
  console.log(`wrote ${outPath} (${decompressed.length} bytes)`);
  return outPath;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  downloadPostcodes().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
