/**
 * Sync generated city-hero geo JSON into the host website module.
 * Location: scripts/geo/sync-cities-to-host.ts
 *
 * Usage:
 *   npm run geo:sync-host
 *   HOST_CITY_HERO_DATA=/path/to/module/data npm run geo:sync-host
 */
import fs from "node:fs";
import path from "node:path";
import { GENERATED, ROOT } from "./paths";

const DEFAULT_HOST_DATA = path.resolve(
  ROOT,
  "../halteverbot123 - website storyblok/hv123-website-bp7/frontend/src/modules/city-hero-map/data",
);

const FILES = [
  "cities.generated.json",
  "postcode-points.generated.json",
] as const;

export function syncCitiesToHost(): void {
  const destDir = process.env.HOST_CITY_HERO_DATA
    ? path.resolve(process.env.HOST_CITY_HERO_DATA)
    : DEFAULT_HOST_DATA;

  if (!fs.existsSync(destDir)) {
    console.error(`Host data dir missing: ${destDir}`);
    console.error("Set HOST_CITY_HERO_DATA to the city-hero-map/data folder.");
    process.exit(1);
  }

  for (const name of FILES) {
    const src = path.join(GENERATED, name);
    if (!fs.existsSync(src)) {
      console.error(`missing ${src} — run npm run geo:generate first`);
      process.exit(1);
    }
    const dest = path.join(destDir, name);
    fs.copyFileSync(src, dest);
    console.log(`synced ${name} → ${dest}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  syncCitiesToHost();
}
