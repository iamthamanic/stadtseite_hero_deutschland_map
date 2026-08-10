/**
 * Paths and helpers for geo generation scripts.
 * Location: scripts/geo/paths.ts
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "../..");
export const CACHE = path.join(ROOT, "scripts/geo/.cache");
export const GENERATED = path.join(ROOT, "src/data/generated");
export const PUBLIC_DATA = path.join(ROOT, "public/data");
export const SEED = path.join(ROOT, "src/data/seed");

export const POSTCODE_RELEASE = "2026.02";
export const POSTCODE_URL = `https://github.com/yetzt/postleitzahlen/releases/download/${POSTCODE_RELEASE}/postleitzahlen.topojson.br`;
