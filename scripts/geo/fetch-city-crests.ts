/**
 * Download municipal coats of arms (Wappen) from Wikidata P94 → Wikimedia Commons.
 * Saves SVGs under public/assets/city-crests/{ags}.svg and regenerates city-assets index.
 * Location: scripts/geo/fetch-city-crests.ts
 */
import fs from "node:fs";
import path from "node:path";
import { GENERATED, PUBLIC_DATA, ROOT, SEED } from "./paths";

const CREST_DIR = path.join(ROOT, "public/assets/city-crests");
const UA =
  "halteverbot123-city-hero-map/0.1 (local crest pipeline; contact: geo scripts)";

/** Commons filenames when Wikidata P94 is missing or odd. */
const COMMONS_FALLBACK: Record<string, string> = {
  "11000000": "Coat_of_arms_of_Berlin.svg",
  "02000000": "Coat_of_arms_of_Hamburg.svg",
  "09162000": "Muenchen_Kleines_Stadtwappen.svg",
  "05315000": "DEU_Koeln_COA.svg",
  "06412000": "DEU_Frankfurt_am_Main_COA.svg",
  "14612000": "Dresden_stadtwappen.svg",
  "01001000": "DEU_Flensburg_COA.svg",
  "08335043": "Wappen_Konstanz.svg",
  "14626110": "Wappen_Goerlitz.svg",
  "10041100": "DEU_Saarbruecken_COA.svg",
};

type CitySeed = {
  ags: string;
  name: string;
};

type CrestIndexEntry = {
  crest: {
    available: boolean;
    src?: string;
    alt?: string;
    commonsFile?: string;
  };
};

function writeJson(name: string, payload: unknown): void {
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const text = `${JSON.stringify(payload, null, 2)}\n`;
  fs.writeFileSync(path.join(GENERATED, name), text);
  fs.writeFileSync(path.join(PUBLIC_DATA, name), text);
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "*/*" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchBuffer(url: string, attempt = 1): Promise<Buffer> {
  const clean = url.split("?")[0];
  const res = await fetch(clean, {
    headers: {
      "User-Agent": UA,
      Accept: "image/svg+xml,image/*,*/*",
      Referer: "https://commons.wikimedia.org/",
    },
  });
  if (res.status === 429 && attempt < 5) {
    const wait = attempt * 2500;
    console.warn(`  429 → wait ${wait}ms (${clean})`);
    await new Promise((r) => setTimeout(r, wait));
    return fetchBuffer(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${clean}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Resolve Commons file title → direct upload.wikimedia.org URL */
async function commonsFileUrl(fileTitle: string): Promise<string> {
  const title = fileTitle.startsWith("File:")
    ? fileTitle
    : `File:${fileTitle}`;
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.searchParams.set("action", "query");
  api.searchParams.set("titles", title);
  api.searchParams.set("prop", "imageinfo");
  api.searchParams.set("iiprop", "url");
  api.searchParams.set("format", "json");
  api.searchParams.set("origin", "*");

  const json = JSON.parse(await fetchText(api.toString())) as {
    query?: {
      pages?: Record<
        string,
        { imageinfo?: Array<{ url?: string }>; missing?: string }
      >;
    };
  };
  const page = Object.values(json.query?.pages ?? {})[0];
  const url = page?.imageinfo?.[0]?.url;
  if (!url) throw new Error(`Commons URL missing for ${title}`);
  return url;
}

/** Wikidata: AGS (P439) → coat of arms image filename (P94) */
async function wikidataCrestMap(agsList: string[]): Promise<Map<string, string>> {
  const values = agsList.map((a) => `"${a}"`).join(" ");
  const sparql = `
SELECT ?ags ?coa WHERE {
  VALUES ?ags { ${values} }
  ?item wdt:P439 ?ags .
  ?item wdt:P94 ?coa .
}`;
  const url = new URL("https://query.wikidata.org/sparql");
  url.searchParams.set("query", sparql);
  url.searchParams.set("format", "json");

  const json = JSON.parse(await fetchText(url.toString())) as {
    results: {
      bindings: Array<{
        ags: { value: string };
        coa: { value: string };
      }>;
    };
  };

  const map = new Map<string, string>();
  for (const row of json.results.bindings) {
    const ags = row.ags.value;
    // coa is like http://commons.wikimedia.org/wiki/Special:FilePath/Foo.svg
    const raw = decodeURIComponent(row.coa.value.split("/").pop() ?? "");
    if (raw && !map.has(ags)) map.set(ags, raw);
  }
  return map;
}

function loadCities(): CitySeed[] {
  const seed = JSON.parse(
    fs.readFileSync(path.join(SEED, "cities.seed.json"), "utf8"),
  ) as { data: Record<string, CitySeed> };
  return Object.values(seed.data);
}

export async function fetchCityCrests(opts?: { onlyMissing?: boolean }): Promise<void> {
  fs.mkdirSync(CREST_DIR, { recursive: true });
  const cities = loadCities();
  const agsList = cities.map((c) => c.ags);

  // Preserve existing index when re-running for missing only
  let existing: Record<string, CrestIndexEntry> = {};
  const assetsPath = path.join(GENERATED, "city-assets.generated.json");
  if (fs.existsSync(assetsPath)) {
    existing = (
      JSON.parse(fs.readFileSync(assetsPath, "utf8")) as {
        data: Record<string, CrestIndexEntry>;
      }
    ).data;
  }

  console.log(`Fetching Wikidata P94 for ${agsList.length} cities…`);
  let wdMap = new Map<string, string>();
  try {
    wdMap = await wikidataCrestMap(agsList);
    console.log(`Wikidata hits: ${wdMap.size}`);
  } catch (err) {
    console.warn("Wikidata SPARQL failed, using Commons fallbacks only:", err);
  }

  const data: Record<string, CrestIndexEntry> = { ...existing };

  for (const city of cities) {
    const already =
      opts?.onlyMissing &&
      existing[city.ags]?.crest?.available &&
      existing[city.ags]?.crest?.src &&
      fs.existsSync(
        path.join(ROOT, "public", existing[city.ags].crest.src!.replace(/^\//, "")),
      );
    if (already) {
      console.log(`  keep ${city.name}`);
      continue;
    }

    const commonsFile =
      wdMap.get(city.ags) ?? COMMONS_FALLBACK[city.ags] ?? null;
    const localName = `${city.ags}.svg`;
    const localPath = path.join(CREST_DIR, localName);
    const publicSrc = `/assets/city-crests/${localName}`;

    if (!commonsFile) {
      console.warn(`  skip ${city.name} (${city.ags}): no Commons file`);
      data[city.ags] = { crest: { available: false } };
      continue;
    }

    try {
      // Be nice to Commons — sequential + pause
      await new Promise((r) => setTimeout(r, 900));
      const remote = await commonsFileUrl(commonsFile);
      const buf = await fetchBuffer(remote);
      // Prefer SVG; if Commons returns PNG/JPG, still store with .svg only when SVG
      const isSvg =
        remote.toLowerCase().includes(".svg") ||
        buf.slice(0, 200).toString("utf8").includes("<svg");
      const outPath = isSvg
        ? localPath
        : path.join(CREST_DIR, `${city.ags}${path.extname(remote) || ".png"}`);
      fs.writeFileSync(outPath, buf);
      const src = isSvg
        ? publicSrc
        : `/assets/city-crests/${path.basename(outPath)}`;
      data[city.ags] = {
        crest: {
          available: true,
          src,
          alt: `Wappen ${city.name}`,
          commonsFile,
        },
      };
      console.log(`  ok ${city.name} ← ${commonsFile} (${buf.length} bytes)`);
    } catch (err) {
      console.warn(`  fail ${city.name}:`, err);
      data[city.ags] = { crest: { available: false } };
    }
  }

  writeJson("city-assets.generated.json", {
    _meta: {
      generatedAt: new Date().toISOString(),
      source: "wikidata-P94+commons",
      sourceVersion: "1",
      generatorVersion: "1",
      note: "Local copies for hero pin; no runtime Commons requests",
    },
    data,
  });

  const ok = Object.values(data).filter((d) => d.crest.available).length;
  console.log(`city-assets: ${ok}/${cities.length} crests available`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const onlyMissing = process.argv.includes("--missing");
  fetchCityCrests({ onlyMissing }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
