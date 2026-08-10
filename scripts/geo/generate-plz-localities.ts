/**
 * Build PLZ → locality name (+ AGS when matched to known cities) for all German postcodes.
 * Source: npm `postleitzahlen` plz.full.json (OSM / suche-postleitzahl.org, ODbL).
 * Location: scripts/geo/generate-plz-localities.ts
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { CACHE, GENERATED, PUBLIC_DATA, ROOT, SEED } from "./paths";

type Locality = {
  name: string;
  /** Present when name matches a seeded municipality (for crest lookup). */
  ags?: string;
};

type CitiesSeed = {
  data: Record<string, { ags: string; name: string; primaryPostcode: string }>;
};

function writeJson(name: string, payload: unknown): void {
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const text = `${JSON.stringify(payload)}\n`;
  fs.writeFileSync(path.join(GENERATED, name), text);
  fs.writeFileSync(path.join(PUBLIC_DATA, name), text);
}

function normalizeName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
}

function ensurePlzFullJson(): string {
  const dest = path.join(CACHE, "plz.full.json");
  if (fs.existsSync(dest)) return dest;

  fs.mkdirSync(CACHE, { recursive: true });
  const packDir = path.join(CACHE, "plzpkg");
  fs.mkdirSync(packDir, { recursive: true });

  const tgz = path.join(CACHE, "postleitzahlen.tgz");
  console.log("Downloading npm package postleitzahlen…");
  execSync(`npm pack postleitzahlen --pack-destination "${CACHE}"`, {
    cwd: ROOT,
    stdio: "inherit",
  });
  const packed = fs
    .readdirSync(CACHE)
    .find((f) => f.startsWith("postleitzahlen-") && f.endsWith(".tgz"));
  if (!packed) throw new Error("npm pack postleitzahlen failed");
  fs.renameSync(path.join(CACHE, packed), tgz);

  execSync(`tar -xzf "${tgz}" -C "${packDir}"`, { stdio: "inherit" });
  // npm pack can create non-executable dirs on some systems
  execSync(`chmod -R u+rwx "${packDir}"`);

  const src = path.join(packDir, "package/data/plz.full.json");
  if (!fs.existsSync(src)) throw new Error(`missing ${src}`);
  fs.copyFileSync(src, dest);
  console.log(`cached ${dest}`);
  return dest;
}

export function generatePlzLocalities(): void {
  const plzFullPath = ensurePlzFullJson();
  const plzFull = JSON.parse(fs.readFileSync(plzFullPath, "utf8")) as Record<
    string,
    string[]
  >;

  const cities = JSON.parse(
    fs.readFileSync(path.join(SEED, "cities.seed.json"), "utf8"),
  ) as CitiesSeed;

  const byNorm = new Map<string, { ags: string; name: string }>();
  for (const c of Object.values(cities.data)) {
    byNorm.set(normalizeName(c.name), { ags: c.ags, name: c.name });
    // Common short forms
    if (c.name === "Frankfurt am Main") {
      byNorm.set("frankfurt", { ags: c.ags, name: c.name });
      byNorm.set("frankfurtammain", { ags: c.ags, name: c.name });
    }
  }

  const data: Record<string, Locality> = {};
  let withAgs = 0;

  for (const [plz, names] of Object.entries(plzFull)) {
    if (!/^\d{5}$/.test(plz) || !names?.length) continue;

    let matched: { ags: string; name: string } | undefined;
    for (const n of names) {
      const hit = byNorm.get(normalizeName(n));
      if (hit) {
        matched = hit;
        break;
      }
    }

    if (matched) {
      data[plz] = { name: matched.name, ags: matched.ags };
      withAgs += 1;
    } else {
      data[plz] = { name: names[0] };
    }
  }

  // Ensure seed primary PLZs always resolve to the seed city
  for (const c of Object.values(cities.data)) {
    data[c.primaryPostcode] = { name: c.name, ags: c.ags };
  }

  writeJson("plz-localities.generated.json", {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: "postleitzahlen/plz.full.json",
      sourceVersion: "1.0.0",
      generatorVersion: "1",
      note: "ODbL (OSM / suche-postleitzahl.org). ags only when matched to cities.seed.",
    },
    data,
  });

  console.log(
    `plz-localities: ${Object.keys(data).length} PLZs (${withAgs} with AGS/crest match)`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generatePlzLocalities();
}
