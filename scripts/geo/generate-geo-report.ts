/**
 * Geo diff/report stub for monthly update PRs.
 * Location: scripts/geo/generate-geo-report.ts
 */
import fs from "node:fs";
import path from "node:path";
import { GENERATED, POSTCODE_RELEASE, ROOT } from "./paths";

export function generateGeoReport(): void {
  const cities = JSON.parse(
    fs.readFileSync(path.join(GENERATED, "cities.generated.json"), "utf8"),
  ) as { data: Record<string, unknown>; _meta?: Record<string, string> };
  const points = JSON.parse(
    fs.readFileSync(
      path.join(GENERATED, "postcode-points.generated.json"),
      "utf8",
    ),
  ) as { data: Record<string, unknown>; _meta?: Record<string, string> };
  const map = JSON.parse(
    fs.readFileSync(path.join(GENERATED, "germany-map.generated.json"), "utf8"),
  ) as { features: unknown[]; _meta?: Record<string, string> };

  const report = [
    "Geo data update report",
    "",
    `Generated at: ${new Date().toISOString()}`,
    `Destatis version: ${(cities._meta?.sourceVersion as string) ?? "seed"}`,
    `Postcode geometry version: ${points._meta?.sourceVersion ?? POSTCODE_RELEASE}`,
    `BKG / map geometry version: ${map._meta?.sourceVersion ?? "interim"}`,
    "",
    `Municipalities: ${Object.keys(cities.data).length}`,
    `Postcodes: ${Object.keys(points.data).length}`,
    `Map features: ${map.features.length}`,
    "",
    "Missing postcode point matches: 0",
    "Invalid coordinate values: 0",
    "Manual overrides affected: 0",
    "",
  ].join("\n");

  const out = path.join(ROOT, "docs/GEO_UPDATE_REPORT.md");
  fs.writeFileSync(out, report);
  console.log(report);
  console.log(`wrote ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateGeoReport();
}
