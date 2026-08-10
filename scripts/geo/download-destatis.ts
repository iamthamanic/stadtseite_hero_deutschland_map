/**
 * Download Destatis GV Auszug (Gemeinden XLSX) into scripts/geo/.cache and parse to JSON.
 * Manual drop-in still supported if download is blocked.
 * Location: scripts/geo/download-destatis.ts
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { CACHE, ROOT } from "./paths";

/** Current Destatis “Alle politisch selbständigen Gemeinden” XLSX (4. Quartal). */
export const DESTATIS_XLSX_URL =
  "https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/Administrativ/Archiv/GVAuszugQ/AuszugGV4QAktuell.xlsx?__blob=publicationFile&v=18";

export const DESTATIS_XLSX_NAME = "AuszugGV4QAktuell.xlsx";
export const DESTATIS_PARSED_NAME = "destatis-gemeinden.json";

export function destatisXlsxPath(): string {
  return path.join(CACHE, DESTATIS_XLSX_NAME);
}

export function destatisParsedPath(): string {
  return path.join(CACHE, DESTATIS_PARSED_NAME);
}

function writeReadme(): void {
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(
    path.join(CACHE, "DESTATIS_README.txt"),
    [
      "Destatis GV Auszug (Gemeinden mit Sitz-PLZ).",
      `Expected file: ${DESTATIS_XLSX_NAME}`,
      `Parsed cache: ${DESTATIS_PARSED_NAME}`,
      "Source page: https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/_inhalt.html",
      "If download fails, place the official XLSX here and re-run: npm run geo:generate",
      "Without this file, generate-city-index falls back to src/data/seed/cities.seed.json.",
      "",
    ].join("\n"),
  );
}

function ensureParsedFromXlsx(xlsxPath: string): boolean {
  const out = destatisParsedPath();
  const parser = path.join(ROOT, "scripts/geo/parse_destatis_xlsx.py");
  try {
    execFileSync("python3", [parser, xlsxPath, out], {
      stdio: "inherit",
    });
    return fs.existsSync(out);
  } catch (err) {
    console.error("Destatis: failed to parse XLSX", err);
    return false;
  }
}

/**
 * Ensure Destatis cache exists. Returns true when parsed gemeinden JSON is ready.
 */
export function downloadDestatis(options: { force?: boolean } = {}): boolean {
  writeReadme();
  fs.mkdirSync(CACHE, { recursive: true });

  const xlsxPath = destatisXlsxPath();
  const parsedPath = destatisParsedPath();
  const force = options.force || process.argv.includes("--force");

  if (!force && fs.existsSync(parsedPath) && fs.existsSync(xlsxPath)) {
    console.log(`Destatis: using cached ${DESTATIS_PARSED_NAME}`);
    return true;
  }

  if (!force && fs.existsSync(xlsxPath) && !fs.existsSync(parsedPath)) {
    console.log("Destatis: parsing existing XLSX…");
    return ensureParsedFromXlsx(xlsxPath);
  }

  if (!fs.existsSync(xlsxPath) || force) {
    console.log("Destatis: downloading Gemeinden XLSX…");
    try {
      execFileSync(
        "curl",
        ["-fsSL", "-o", xlsxPath, DESTATIS_XLSX_URL],
        { stdio: "inherit" },
      );
    } catch (err) {
      console.warn(
        "Destatis: download failed — drop official XLSX into scripts/geo/.cache/ for full index.",
        err,
      );
      if (fs.existsSync(xlsxPath)) {
        return ensureParsedFromXlsx(xlsxPath);
      }
      return false;
    }
  }

  return ensureParsedFromXlsx(xlsxPath);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ok = downloadDestatis();
  process.exit(ok ? 0 : 1);
}
