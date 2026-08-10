/**
 * Resolve city geography for Storyblok/page generator — never guesses coordinates.
 * Location: src/lib/geo/resolveCityGeo.ts
 */
import { normalizeCityName } from "./normalizeCityName";
import type {
  CityAssetRecord,
  CityRecord,
  GeoErrorCode,
  PostcodePoint,
  ResolvedCityGeo,
} from "./types";

export class CityHeroGeoError extends Error {
  readonly code: GeoErrorCode;
  readonly details: Record<string, string | undefined>;

  constructor(
    code: GeoErrorCode,
    details: Record<string, string | undefined> = {},
  ) {
    super(
      `[CITY_HERO_GEO_ERROR] ${code} ${JSON.stringify(details)}`,
    );
    this.name = "CityHeroGeoError";
    this.code = code;
    this.details = details;
  }
}

export type ResolveCityGeoInput = {
  cityName: string;
  storySlug?: string;
  municipalityAgs?: string;
  primaryPostcode?: string;
  mapLatitude?: number;
  mapLongitude?: number;
  manualGeoOverride?: boolean;
  manualLatitude?: number;
  manualLongitude?: number;
  cityCrestOverride?: string;
  cities: Record<string, CityRecord>;
  postcodePoints: Record<string, PostcodePoint>;
  cityAssets?: Record<string, CityAssetRecord>;
};

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** Plausible Germany bbox for product validation (soft). */
function inGermanyBbox(lat: number, lng: number): boolean {
  return lat >= 47.2 && lat <= 55.2 && lng >= 5.8 && lng <= 15.1;
}

/**
 * Resolve marker coordinates. Never falls back to Germany center / Berlin / 0,0.
 */
export function resolveCityGeo(input: ResolveCityGeoInput): ResolvedCityGeo {
  if (input.manualGeoOverride) {
    const lat = input.manualLatitude;
    const lng = input.manualLongitude;
    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !isValidLatLng(lat, lng)
    ) {
      throw new CityHeroGeoError("MANUAL_OVERRIDE_INVALID", {
        story: input.storySlug,
        city: input.cityName,
      });
    }
    if (!inGermanyBbox(lat, lng)) {
      throw new CityHeroGeoError("MANUAL_OVERRIDE_INVALID", {
        story: input.storySlug,
        city: input.cityName,
        reason: "outside_germany_bbox",
      });
    }
    return {
      name: input.cityName,
      ags: input.municipalityAgs,
      postcode: input.primaryPostcode ?? "manual",
      latitude: lat,
      longitude: lng,
      crestUrl: resolveCrest(input),
      status: "manual",
    };
  }

  // Prefer already-written Storyblok coordinates (page generator output)
  if (
    typeof input.mapLatitude === "number" &&
    typeof input.mapLongitude === "number"
  ) {
    if (!isValidLatLng(input.mapLatitude, input.mapLongitude)) {
      throw new CityHeroGeoError("INVALID_COORDINATE", {
        story: input.storySlug,
        city: input.cityName,
      });
    }
    return {
      name: input.cityName,
      ags: input.municipalityAgs,
      postcode: input.primaryPostcode ?? "",
      latitude: input.mapLatitude,
      longitude: input.mapLongitude,
      crestUrl: resolveCrest(input),
      status: "resolved",
    };
  }

  let city: CityRecord | undefined;
  if (input.municipalityAgs) {
    city = input.cities[input.municipalityAgs];
    if (!city) {
      throw new CityHeroGeoError("AGS_NOT_FOUND", {
        story: input.storySlug,
        city: input.cityName,
        ags: input.municipalityAgs,
      });
    }
  } else {
    const needle = normalizeCityName(input.cityName);
    const matches = Object.values(input.cities).filter(
      (c) => normalizeCityName(c.name) === needle,
    );
    if (matches.length === 0) {
      throw new CityHeroGeoError("CITY_NOT_FOUND", {
        story: input.storySlug,
        city: input.cityName,
        reason: "municipality_not_found",
      });
    }
    if (matches.length > 1) {
      throw new CityHeroGeoError("CITY_AMBIGUOUS", {
        story: input.storySlug,
        city: input.cityName,
      });
    }
    city = matches[0];
  }

  const postcode = input.primaryPostcode ?? city.primaryPostcode;
  if (!postcode || !/^\d{5}$/.test(postcode)) {
    throw new CityHeroGeoError("PRIMARY_POSTCODE_MISSING", {
      story: input.storySlug,
      city: input.cityName,
      ags: city.ags,
    });
  }

  const point = input.postcodePoints[postcode];
  if (!point) {
    throw new CityHeroGeoError("POSTCODE_POINT_MISSING", {
      story: input.storySlug,
      city: input.cityName,
      postcode,
    });
  }

  if (!isValidLatLng(point.lat, point.lng)) {
    throw new CityHeroGeoError("INVALID_COORDINATE", {
      story: input.storySlug,
      city: input.cityName,
      postcode,
    });
  }

  return {
    name: city.name,
    ags: city.ags,
    postcode,
    latitude: point.lat,
    longitude: point.lng,
    crestUrl: resolveCrest({ ...input, municipalityAgs: city.ags }),
    status: "resolved",
    sourceVersion: point.sourceVersion,
  };
}

function resolveCrest(input: ResolveCityGeoInput): string | undefined {
  if (input.cityCrestOverride) return input.cityCrestOverride;
  const ags = input.municipalityAgs;
  if (!ags || !input.cityAssets) return undefined;
  const asset = input.cityAssets[ags];
  if (asset?.crest?.available && asset.crest.src) return asset.crest.src;
  return undefined;
}
