/**
 * Placeholder for Destatis GV-ISys download — place CSV/XLS in cache and parse.
 * Location: scripts/geo/download-destatis.ts
 */
import fs from "node:fs";
import path from "node:path";
import { CACHE } from "./paths";

export function downloadDestatis(): void {
  fs.mkdirSync(CACHE, { recursive: true });
  const marker = path.join(CACHE, "DESTATIS_README.txt");
  fs.writeFileSync(
    marker,
    [
      "Place Destatis GV-ISys export here (see docs/GEO_DATA_SOURCES.md).",
      "Expected: municipality AGS + administrative-seat postcode.",
      "Until then, geo:generate uses src/data/seed/cities.seed.json.",
      "",
    ].join("\n"),
  );
  console.log("Destatis: seed mode — drop official file into scripts/geo/.cache/");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  downloadDestatis();
}
