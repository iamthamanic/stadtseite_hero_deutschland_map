/**
 * Normalize German municipality / city labels for index matching.
 * Location: src/lib/geo/normalizeCityName.ts
 */

const SUFFIX_RE =
  /,\s*(freie und hansestadt|hansestadt|landeshauptstadt|universitätsstadt|kreisfreie stadt|kreisstadt|stadt|gemeinde|markt|gkst|gk?st\.?|st\.?|m\.?|gem\.?|gemfr\.?\s*gebiet)\s*$/i;

export function foldUmlauts(value: string): string {
  return value
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/Ä/g, "Ae")
    .replace(/Ö/g, "Oe")
    .replace(/Ü/g, "Ue")
    .replace(/ß/g, "ss");
}

/** Strip Destatis-style type suffixes from an official Gemeindename. */
export function stripMunicipalitySuffix(name: string): string {
  let n = name.trim();
  for (let i = 0; i < 3; i += 1) {
    const next = n.replace(SUFFIX_RE, "").trim();
    if (next === n) break;
    n = next;
  }
  return n;
}

/**
 * Canonical key for name matching (lowercase, umlauts folded, suffixes stripped,
 * punctuation normalized).
 */
export function normalizeCityName(name: string): string {
  return foldUmlauts(stripMunicipalitySuffix(name))
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.’'`]/g, "")
    .replace(/\s*\/\s*/g, " ")
    .replace(/\s*-\s*/g, "-")
    .trim();
}
