/**
 * Sync local crests for every locality name in plz-localities:
 * 1) Wikidata P439+P94 catalog (by Bundesland AGS prefix)
 * 2) Match unique PLZ locality names → AGS + Commons file
 * 3) Download SVGs to public/assets/city-crests/{ags}.svg
 * 4) Rewrite city-assets + enrich plz-localities with AGS
 * Location: scripts/geo/sync-crests-for-localities.ts
 */
import fs from "node:fs";
import path from "node:path";
import { CACHE, GENERATED, PUBLIC_DATA, ROOT } from "./paths";

const CREST_DIR = path.join(ROOT, "public/assets/city-crests");
const CATALOG_PATH = path.join(CACHE, "wikidata-crest-catalog.json");
/** Wikimedia's UA policy requires a contact URL or address. Without one,
    upload.wikimedia.org answers 429 no matter how slowly we request. */
const UA = `halteverbot123-city-hero-map/0.1 (${
  process.env.WIKIMEDIA_CONTACT ?? "https://halteverbot123.de; kontakt@halteverbot123.de"
})`;

const CREST_REQUEST_DELAY_MS = Number(
  process.env.CREST_REQUEST_DELAY_MS ?? 500,
);

/** 2-digit AGS state prefixes (Destatis). */
const STATE_PREFIXES = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
];

type CatalogRow = {
  ags: string;
  label: string;
  commonsFile: string;
};

type CrestEntry = {
  crest: {
    available: boolean;
    src?: string;
    alt?: string;
    commonsFile?: string;
  };
};

function normalizeName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
}

function writeJson(filePath: string, payload: unknown, pretty = false): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const text = pretty
    ? `${JSON.stringify(payload, null, 2)}\n`
    : `${JSON.stringify(payload)}\n`;
  fs.writeFileSync(filePath, text);
}

function writeGenerated(name: string, payload: unknown, pretty = false): void {
  fs.mkdirSync(GENERATED, { recursive: true });
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const text = pretty
    ? `${JSON.stringify(payload, null, 2)}\n`
    : `${JSON.stringify(payload)}\n`;
  fs.writeFileSync(path.join(GENERATED, name), text);
  fs.writeFileSync(path.join(PUBLIC_DATA, name), text);
}

async function sparql(query: string): Promise<{
  results: { bindings: Array<Record<string, { value: string }>> };
}> {
  const res = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: {
      "User-Agent": UA,
      Accept: "application/sparql-results+json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ query }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`SPARQL ${res.status}: ${text.slice(0, 240)}`);
  return JSON.parse(text) as {
    results: { bindings: Array<Record<string, { value: string }>> };
  };
}

function commonsFileFromUri(uri: string): string {
  return decodeURIComponent(uri.split("/").pop() ?? "");
}

async function buildCatalog(): Promise<CatalogRow[]> {
  if (fs.existsSync(CATALOG_PATH)) {
    const cached = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8")) as {
      rows: CatalogRow[];
    };
    if (cached.rows?.length) {
      console.log(`catalog cache hit: ${cached.rows.length} rows`);
      return cached.rows;
    }
  }

  const rows: CatalogRow[] = [];
  for (const prefix of STATE_PREFIXES) {
    const query = `
SELECT ?ags ?label ?coa WHERE {
  ?item wdt:P439 ?ags .
  ?item wdt:P94 ?coa .
  ?item rdfs:label ?label .
  FILTER(LANG(?label) = "de")
  FILTER(STRLEN(?ags) = 8)
  FILTER(STRSTARTS(?ags, "${prefix}"))
}`;
    let attempt = 0;
    for (;;) {
      try {
        attempt += 1;
        const json = await sparql(query);
        for (const b of json.results.bindings) {
          const ags = b.ags?.value;
          const label = b.label?.value;
          const coa = b.coa?.value;
          if (!ags || !label || !coa) continue;
          const commonsFile = commonsFileFromUri(coa);
          if (!commonsFile) continue;
          rows.push({ ags, label, commonsFile });
        }
        console.log(`  prefix ${prefix}: +${json.results.bindings.length}`);
        break;
      } catch (err) {
        if (attempt >= 4) throw err;
        const wait = attempt * 3000;
        console.warn(`  prefix ${prefix} failed (try ${attempt}), wait ${wait}ms`);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
    await new Promise((r) => setTimeout(r, 800));
  }

  // Dedupe by AGS (first label wins)
  const byAgs = new Map<string, CatalogRow>();
  for (const row of rows) {
    if (!byAgs.has(row.ags)) byAgs.set(row.ags, row);
  }
  const unique = [...byAgs.values()];
  writeJson(
    CATALOG_PATH,
    {
      generatedAt: new Date().toISOString(),
      source: "wikidata-P439+P94",
      rows: unique,
    },
    true,
  );
  console.log(`catalog written: ${unique.length}`);
  return unique;
}

/** Redirects straight to the upload host, so we skip the imageinfo lookup and
    halve the requests per crest. The file name is all we need. */
function commonsDirectUrl(fileTitle: string): string {
  const name = fileTitle.replace(/^File:/, "");
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}`;
}

async function downloadFile(url: string, attempt = 1): Promise<Buffer> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "image/svg+xml,image/*,*/*",
      Referer: "https://commons.wikimedia.org/",
    },
  });
  // Short ladder on purpose: a sustained 429 here means we are blocked, not
  // throttled, and a long ladder just hides that behind 5 minutes per file.
  if (res.status === 429 && attempt < 4) {
    const wait = attempt * 8_000;
    console.warn(`  429 wait ${wait}ms`);
    await new Promise((r) => setTimeout(r, wait));
    return downloadFile(url, attempt + 1);
  }
  if (res.status === 429) {
    throw new Error(
      `HTTP 429 ${url} — Wikimedia blockt den User-Agent. Kontakt via WIKIMEDIA_CONTACT setzen.`,
    );
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Register crest from on-disk file without hitting Commons. */
function registerLocalFile(
  data: Record<string, CrestEntry>,
  name: string,
  ags: string,
  commonsFile: string,
): boolean {
  for (const ext of [".svg", ".png", ".jpg", ".jpeg", ".webp"]) {
    const localName = `${ags}${ext}`;
    const localPath = path.join(CREST_DIR, localName);
    if (!fs.existsSync(localPath)) continue;
    data[ags] = {
      crest: {
        available: true,
        src: `/assets/city-crests/${localName}`,
        alt: `Wappen ${name}`,
        commonsFile,
      },
    };
    return true;
  }
  return false;
}

function loadLocalityNames(): Map<string, { name: string; count: number }> {
  const locPath = path.join(GENERATED, "plz-localities.generated.json");
  const json = JSON.parse(fs.readFileSync(locPath, "utf8")) as {
    data: Record<string, { name: string; ags?: string }>;
  };
  const map = new Map<string, { name: string; count: number }>();
  for (const v of Object.values(json.data)) {
    const key = normalizeName(v.name);
    const cur = map.get(key);
    if (cur) cur.count += 1;
    else map.set(key, { name: v.name, count: 1 });
  }
  return map;
}

function enrichLocalities(byNormLabel: Map<string, CatalogRow>): void {
  const locPath = path.join(GENERATED, "plz-localities.generated.json");
  const json = JSON.parse(fs.readFileSync(locPath, "utf8")) as {
    _meta: Record<string, string>;
    data: Record<string, { name: string; ags?: string }>;
  };

  let enriched = 0;
  for (const [plz, row] of Object.entries(json.data)) {
    const hit = byNormLabel.get(normalizeName(row.name));
    if (!hit) continue;
    if (row.ags === hit.ags) continue;
    json.data[plz] = { name: row.name, ags: hit.ags };
    enriched += 1;
  }

  json._meta = {
    ...json._meta,
    enrichedAt: new Date().toISOString(),
    crestEnrichment: "wikidata-label-match",
  };
  writeGenerated("plz-localities.generated.json", json);
  console.log(`plz-localities enriched: ${enriched} rows got/updated AGS`);
}

export async function syncCrestsForLocalities(opts?: {
  onlyMissing?: boolean;
  svgOnly?: boolean;
  enrichOnly?: boolean;
  limit?: number;
}): Promise<void> {
  fs.mkdirSync(CREST_DIR, { recursive: true });
  const catalog = await buildCatalog();
  const byNorm = new Map<string, CatalogRow>();
  for (const row of catalog) {
    const key = normalizeName(row.label);
    if (!byNorm.has(key)) byNorm.set(key, row);
  }

  const localityNames = loadLocalityNames();
  const needed: Array<{ name: string; row: CatalogRow; count: number }> = [];
  for (const [norm, meta] of localityNames) {
    const row = byNorm.get(norm);
    if (!row) continue;
    if (opts?.svgOnly && !row.commonsFile.toLowerCase().endsWith(".svg")) {
      continue;
    }
    needed.push({ name: meta.name, row, count: meta.count });
  }
  needed.sort((a, b) => b.count - a.count);
  const work = opts?.limit ? needed.slice(0, opts.limit) : needed;
  console.log(
    `need crests for ${work.length}/${localityNames.size} locality names (catalog ${catalog.length})`,
  );

  let existing: Record<string, CrestEntry> = {};
  const assetsPath = path.join(GENERATED, "city-assets.generated.json");
  if (fs.existsSync(assetsPath)) {
    existing = (
      JSON.parse(fs.readFileSync(assetsPath, "utf8")) as {
        data: Record<string, CrestEntry>;
      }
    ).data;
  }

  const data: Record<string, CrestEntry> = { ...existing };
  let ok = 0;
  let skipped = 0;
  let failed = 0;
  let fromDisk = 0;

  for (const item of work) {
    const { ags, commonsFile } = item.row;

    if (registerLocalFile(data, item.name, ags, commonsFile)) {
      fromDisk += 1;
      continue;
    }

    if (
      opts?.onlyMissing &&
      data[ags]?.crest?.available &&
      data[ags]?.crest?.src &&
      fs.existsSync(
        path.join(ROOT, "public", data[ags].crest.src!.replace(/^\//, "")),
      )
    ) {
      skipped += 1;
      continue;
    }

    if (opts?.enrichOnly) {
      skipped += 1;
      continue;
    }

    const ext = commonsFile.toLowerCase().endsWith(".svg")
      ? ".svg"
      : path.extname(commonsFile) || ".png";
    const localName = `${ags}${ext}`;
    const localPath = path.join(CREST_DIR, localName);
    const publicSrc = `/assets/city-crests/${localName}`;

    try {
      // Two requests per crest (lookup + download), so this is ~4/s — polite for
      // Commons once the User-Agent identifies us. Raise it if 429s reappear.
      await new Promise((r) => setTimeout(r, CREST_REQUEST_DELAY_MS));
      const buf = await downloadFile(commonsDirectUrl(commonsFile));
      fs.writeFileSync(localPath, buf);
      data[ags] = {
        crest: {
          available: true,
          src: publicSrc,
          alt: `Wappen ${item.name}`,
          commonsFile,
        },
      };
      ok += 1;
      if (ok % 10 === 0) console.log(`  progress ${ok} downloaded…`);
    } catch (err) {
      failed += 1;
      if (!data[ags]?.crest?.available) {
        data[ags] = { crest: { available: false } };
      }
      console.warn(`  fail ${item.name} (${ags}):`, err);
    }
  }

  const byName: Record<string, string> = {};
  for (const [ags, entry] of Object.entries(data)) {
    if (!entry.crest.available || !entry.crest.src) continue;
    const alt = entry.crest.alt?.replace(/^Wappen\s+/i, "") ?? "";
    if (alt) byName[alt] = entry.crest.src;
    byName[ags] = entry.crest.src;
  }

  writeGenerated(
    "city-assets.generated.json",
    {
      _meta: {
        generatedAt: new Date().toISOString(),
        source: "wikidata-P94+commons",
        sourceVersion: "2",
        generatorVersion: "2",
        note: "Local crests for PLZ localities; no runtime Commons",
        byName,
      },
      data,
    },
    true,
  );

  enrichLocalities(byNorm);

  const available = Object.values(data).filter((d) => d.crest.available).length;
  console.log(
    `done: downloaded=${ok} fromDisk=${fromDisk} skipped=${skipped} failed=${failed} available=${available}`,
  );
}

const isMain =
  process.argv[1]?.includes("sync-crests-for-localities") === true;
if (isMain) {
  const onlyMissing = process.argv.includes("--missing");
  const enrichOnly = process.argv.includes("--enrich-only");
  const svgOnly = !process.argv.includes("--include-raster");
  const limitArg = process.argv.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : undefined;
  syncCrestsForLocalities({
    onlyMissing,
    svgOnly,
    enrichOnly,
    limit,
  }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
