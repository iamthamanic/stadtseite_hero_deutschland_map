/**
 * Name-match report: Preisliste / Host GERMAN_CITIES / locality names vs cities index.
 * Location: scripts/geo/match-city-names.ts
 *
 * Usage:
 *   npm run geo:match
 *   npm run geo:match -- --names=/path/to/names.txt
 */
import fs from "node:fs";
import path from "node:path";
import { normalizeCityName } from "../../src/lib/geo/normalizeCityName";
import { GENERATED, ROOT } from "./paths";

type CityRecord = {
  ags: string;
  name: string;
  primaryPostcode: string;
};

/** Default host GERMAN_CITIES (+ common product names) when no file is passed. */
const DEFAULT_HOST_CITIES = [
  "Berlin",
  "Hamburg",
  "München",
  "Köln",
  "Frankfurt am Main",
  "Stuttgart",
  "Düsseldorf",
  "Dortmund",
  "Essen",
  "Leipzig",
  "Bremen",
  "Dresden",
  "Hannover",
  "Nürnberg",
];

function loadQueryNames(): { names: string[]; source: string } {
  const arg = process.argv.find((a) => a.startsWith("--names="));
  if (arg) {
    const file = arg.slice("--names=".length);
    const text = fs.readFileSync(file, "utf8");
    const names = text
      .split(/\r?\n/)
      .map((l) => l.replace(/#.*/, "").trim())
      .filter(Boolean);
    return { names, source: file };
  }

  const hostCitiesPath = path.resolve(
    ROOT,
    "../halteverbot123 - website storyblok/hv123-website-bp7/scripts/storyblok/cli/templates.ts",
  );
  const hostNames: string[] = [...DEFAULT_HOST_CITIES];
  if (fs.existsSync(hostCitiesPath)) {
    const src = fs.readFileSync(hostCitiesPath, "utf8");
    for (const m of src.matchAll(/\{\s*city:\s*'([^']+)'/g)) {
      hostNames.push(m[1]);
    }
  }

  const localitiesPath = path.join(GENERATED, "plz-localities.generated.json");
  if (fs.existsSync(localitiesPath)) {
    const loc = JSON.parse(fs.readFileSync(localitiesPath, "utf8")) as {
      data: Record<string, { name?: string }>;
    };
    for (const row of Object.values(loc.data ?? {})) {
      if (row.name) hostNames.push(row.name);
    }
  }

  const unique = [...new Set(hostNames)];
  return {
    names: unique,
    source: "GERMAN_CITIES + plz-localities unique names",
  };
}

export function matchCityNames(): void {
  const citiesPath = path.join(GENERATED, "cities.generated.json");
  if (!fs.existsSync(citiesPath)) {
    console.error("missing cities.generated.json — run npm run geo:generate first");
    process.exit(1);
  }
  const cities = JSON.parse(fs.readFileSync(citiesPath, "utf8")) as {
    data: Record<string, CityRecord>;
  };

  const byNorm = new Map<string, CityRecord[]>();
  for (const city of Object.values(cities.data)) {
    const key = normalizeCityName(city.name);
    const list = byNorm.get(key) ?? [];
    list.push(city);
    byNorm.set(key, list);
  }

  const { names, source } = loadQueryNames();
  const matched: Array<{ query: string; ags: string; name: string; postcode: string }> =
    [];
  const ambiguous: Array<{ query: string; hits: string[] }> = [];
  const unmatched: string[] = [];

  for (const query of names) {
    const key = normalizeCityName(query);
    const hits = byNorm.get(key) ?? [];
    if (hits.length === 1) {
      matched.push({
        query,
        ags: hits[0].ags,
        name: hits[0].name,
        postcode: hits[0].primaryPostcode,
      });
    } else if (hits.length > 1) {
      ambiguous.push({
        query,
        hits: hits.map((h) => `${h.ags} ${h.name}`),
      });
    } else {
      unmatched.push(query);
    }
  }

  const lines = [
    "# City name match report",
    "",
    `Generated at: ${new Date().toISOString()}`,
    `Query source: ${source}`,
    `Cities index size: ${Object.keys(cities.data).length}`,
    `Queries: ${names.length}`,
    "",
    `| Status | Count |`,
    `| --- | ---: |`,
    `| matched | ${matched.length} |`,
    `| ambiguous | ${ambiguous.length} |`,
    `| unmatched | ${unmatched.length} |`,
    "",
  ];

  if (ambiguous.length) {
    lines.push("## Ambiguous", "");
    for (const row of ambiguous.slice(0, 100)) {
      lines.push(`- **${row.query}**: ${row.hits.join("; ")}`);
    }
    if (ambiguous.length > 100) {
      lines.push(`- … and ${ambiguous.length - 100} more`);
    }
    lines.push("");
  }

  if (unmatched.length) {
    lines.push("## Unmatched", "");
    for (const name of unmatched.slice(0, 200)) {
      lines.push(`- ${name}`);
    }
    if (unmatched.length > 200) {
      lines.push(`- … and ${unmatched.length - 200} more`);
    }
    lines.push("");
  }

  lines.push("## Matched sample (first 30)", "");
  for (const row of matched.slice(0, 30)) {
    lines.push(
      `- ${row.query} → ${row.ags} ${row.name} (PLZ ${row.postcode})`,
    );
  }
  lines.push("");

  const out = path.join(ROOT, "docs/GEO_CITY_NAME_MATCH_REPORT.md");
  fs.writeFileSync(out, `${lines.join("\n")}\n`);
  console.log(
    `match: ${matched.length} matched, ${ambiguous.length} ambiguous, ${unmatched.length} unmatched`,
  );
  console.log(`wrote ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  matchCityNames();
}
