/**
 * Demo PLZ lookup: coords + locality name for every German PLZ.
 * Crest from local assets by AGS (preferred) or exact locality name match.
 * Location: src/app/api/demo/postcode/route.ts
 */
import { NextResponse } from "next/server";
import pointsJson from "@/data/generated/postcode-points.generated.json";
import localitiesJson from "@/data/generated/plz-localities.generated.json";
import assetsJson from "@/data/generated/city-assets.generated.json";
import type { CityAssetRecord, PostcodePoint } from "@/lib/geo/types";

type PointsFile = { data: Record<string, PostcodePoint> };
type LocalitiesFile = {
  data: Record<string, { name: string; ags?: string }>;
};
type AssetsFile = {
  data: Record<string, CityAssetRecord>;
  _meta?: { byName?: Record<string, string> };
};

const POINTS = (pointsJson as PointsFile).data;
const LOCALITIES = (localitiesJson as LocalitiesFile).data;
const ASSETS_FILE = assetsJson as AssetsFile;
const ASSETS = ASSETS_FILE.data;

function normalizeName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
}

/** AGS → crest, plus reverse index name → crest src from alt / byName. */
const CREST_BY_NAME = new Map<string, string>();
for (const [ags, asset] of Object.entries(ASSETS)) {
  if (!asset.crest?.available || !asset.crest.src) continue;
  const alt = asset.crest.alt?.replace(/^Wappen\s+/i, "") ?? "";
  if (alt) CREST_BY_NAME.set(normalizeName(alt), asset.crest.src);
  CREST_BY_NAME.set(normalizeName(ags), asset.crest.src);
}
if (ASSETS_FILE._meta?.byName) {
  for (const [name, src] of Object.entries(ASSETS_FILE._meta.byName)) {
    CREST_BY_NAME.set(normalizeName(name), src);
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const plz =
      new URL(request.url).searchParams.get("plz")?.replace(/\D/g, "") ?? "";
    if (!/^\d{5}$/.test(plz)) {
      return NextResponse.json(
        { ok: false, error: "invalid_plz" },
        { status: 400 },
      );
    }

    const point = POINTS[plz];
    if (!point) {
      return NextResponse.json(
        { ok: false, error: "not_found", postcode: plz },
        { status: 404 },
      );
    }

    const locality = LOCALITIES[plz];
    const cityName = locality?.name ?? null;
    const ags = locality?.ags ?? null;

    let crestUrl: string | null = null;
    if (ags) {
      const asset = ASSETS[ags];
      if (asset?.crest?.available && asset.crest.src) crestUrl = asset.crest.src;
    }
    if (!crestUrl && cityName) {
      crestUrl = CREST_BY_NAME.get(normalizeName(cityName)) ?? null;
    }

    return NextResponse.json({
      ok: true,
      postcode: plz,
      lat: point.lat,
      lng: point.lng,
      cityName,
      ags,
      crestUrl,
    });
  } catch (err) {
    console.error("[api/demo/postcode]", err);
    return NextResponse.json(
      { ok: false, error: "server_error" },
      { status: 500 },
    );
  }
}
