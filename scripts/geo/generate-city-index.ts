/**
 * Copy seed cities / postcode points / city-assets into generated outputs.
 * Full Destatis + polylabel pipelines hook in here when source files are present.
 * Location: scripts/geo/generate-city-index.ts
 */
import fs from "node:fs";
import path from "node:path";
import { GENERATED, PUBLIC_DATA, SEED } from "./paths";

function writeJson(name: string, payload: unknown): void {
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const text = `${JSON.stringify(payload, null, 2)}\n`;
  fs.writeFileSync(path.join(GENERATED, name), text);
  fs.writeFileSync(path.join(PUBLIC_DATA, name), text);
}

export function generateCityIndex(): void {
  const seed = JSON.parse(
    fs.readFileSync(path.join(SEED, "cities.seed.json"), "utf8"),
  ) as {
    _meta: Record<string, string>;
    data: Record<string, unknown>;
  };

  writeJson("cities.generated.json", {
    _meta: {
      ...seed._meta,
      generatedAt: new Date().toISOString(),
    },
    data: seed.data,
  });
  console.log(`cities: ${Object.keys(seed.data).length}`);
}

export function generateCityAssets(): void {
  // Prefer crest index produced by fetch-city-crests (do not wipe local Wappen)
  const existingPath = path.join(GENERATED, "city-assets.generated.json");
  if (fs.existsSync(existingPath)) {
    const existing = JSON.parse(fs.readFileSync(existingPath, "utf8")) as {
      data?: Record<string, { crest?: { available?: boolean } }>;
    };
    const hasCrests = Object.values(existing.data ?? {}).some(
      (e) => e.crest?.available,
    );
    if (hasCrests) {
      writeJson("city-assets.generated.json", {
        ...existing,
        _meta: {
          ...(typeof existing === "object" &&
          existing &&
          "_meta" in existing &&
          typeof (existing as { _meta: unknown })._meta === "object"
            ? (existing as { _meta: Record<string, string> })._meta
            : {}),
          generatedAt: new Date().toISOString(),
          preserved: "fetch-city-crests",
        },
      });
      console.log("city-assets: preserved existing crests");
      return;
    }
  }

  writeJson("city-assets.generated.json", {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: "curated",
      sourceVersion: "1",
      generatorVersion: "1",
      note: "Run npm run geo:crests to download Wappen",
    },
    data: {
      "11000000": {
        crest: { available: false },
      },
    },
  });
  console.log("city-assets: placeholder written (run geo:crests)");
}

export function generatePostcodePointsFromSeed(): void {
  const seed = JSON.parse(
    fs.readFileSync(path.join(SEED, "postcode-points.seed.json"), "utf8"),
  ) as {
    _meta: Record<string, string>;
    data: Record<string, unknown>;
  };
  writeJson("postcode-points.generated.json", {
    _meta: {
      ...seed._meta,
      generatedAt: new Date().toISOString(),
    },
    data: seed.data,
  });
  console.log(`postcode-points (seed): ${Object.keys(seed.data).length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateCityIndex();
  generateCityAssets();
  generatePostcodePointsFromSeed();
}
