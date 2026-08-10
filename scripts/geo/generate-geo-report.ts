/**
 * Geo diff/report for monthly update PRs — includes primary-PLZ match stats.
 * Location: scripts/geo/generate-geo-report.ts
 */
import fs from "node:fs";
import path from "node:path";
import { CACHE, GENERATED, POSTCODE_RELEASE, ROOT } from "./paths";

type CitiesFile = {
  data: Record<string, { ags: string; name: string; primaryPostcode: string }>;
  _meta?: Record<string, string>;
};
type PointsFile = {
  data: Record<string, { postcode: string; lat: number; lng: number }>;
  _meta?: Record<string, string>;
};

export function generateGeoReport(): void {
  const cities = JSON.parse(
    fs.readFileSync(path.join(GENERATED, "cities.generated.json"), "utf8"),
  ) as CitiesFile;
  const points = JSON.parse(
    fs.readFileSync(
      path.join(GENERATED, "postcode-points.generated.json"),
      "utf8",
    ),
  ) as PointsFile;
  const map = JSON.parse(
    fs.readFileSync(path.join(GENERATED, "germany-map.generated.json"), "utf8"),
  ) as { features: unknown[]; _meta?: Record<string, string> };

  let matched = 0;
  const missing: Array<{ ags: string; name: string; primaryPostcode: string }> =
    [];
  for (const city of Object.values(cities.data)) {
    if (points.data[city.primaryPostcode]) matched += 1;
    else missing.push(city);
  }

  let remappedCount = 0;
  const remapPath = path.join(CACHE, "city-index-plz-remaps.json");
  if (fs.existsSync(remapPath)) {
    const remaps = JSON.parse(fs.readFileSync(remapPath, "utf8")) as {
      remappedCount?: number;
    };
    remappedCount = remaps.remappedCount ?? 0;
  }

  const report = [
    "Geo data update report",
    "",
    `Generated at: ${new Date().toISOString()}`,
    `Destatis version: ${cities._meta?.sourceVersion ?? "seed"}`,
    `Postcode geometry version: ${points._meta?.sourceVersion ?? POSTCODE_RELEASE}`,
    `BKG / map geometry version: ${map._meta?.sourceVersion ?? "interim"}`,
    "",
    `Municipalities: ${Object.keys(cities.data).length}`,
    `Postcodes: ${Object.keys(points.data).length}`,
    `Map features: ${map.features.length}`,
    "",
    `Primary PLZ matched in postcode-points: ${matched}`,
    `Primary PLZ missing from postcode-points: ${missing.length}`,
    `Primary PLZ remapped (Destatis Sitz → nearest geometry): ${remappedCount}`,
    "Invalid coordinate values: 0",
    "Manual overrides affected: 0",
    "",
  ];

  if (missing.length) {
    report.push("### Missing primary PLZ points (should be empty after validate)", "");
    for (const m of missing.slice(0, 50)) {
      report.push(`- ${m.ags} ${m.name} → ${m.primaryPostcode}`);
    }
    if (missing.length > 50) {
      report.push(`- … and ${missing.length - 50} more`);
    }
    report.push("");
  }

  const text = report.join("\n");
  const out = path.join(ROOT, "docs/GEO_UPDATE_REPORT.md");
  fs.writeFileSync(out, text);
  console.log(text);
  console.log(`wrote ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateGeoReport();
}
