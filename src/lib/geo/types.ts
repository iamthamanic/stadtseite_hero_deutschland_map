/**
 * Shared geo types for generated datasets and runtime resolution.
 * Location: src/lib/geo/types.ts
 */
export type GeoMeta = {
  generatedAt: string;
  source: string;
  sourceVersion: string;
  generatorVersion: string;
};

export type CityRecord = {
  ags: string;
  name: string;
  stateCode: string;
  primaryPostcode: string;
};

export type PostcodePoint = {
  postcode: string;
  lat: number;
  lng: number;
  source: string;
  sourceVersion: string;
  method: "polylabel" | "seed" | "manual";
};

export type CityAssetRecord = {
  crest: {
    available: boolean;
    src?: string;
    alt?: string;
  };
};

export type GeoResolutionStatus = "resolved" | "manual" | "error";

export type GeoErrorCode =
  | "CITY_NOT_FOUND"
  | "CITY_AMBIGUOUS"
  | "AGS_NOT_FOUND"
  | "PRIMARY_POSTCODE_MISSING"
  | "POSTCODE_GEOMETRY_MISSING"
  | "POSTCODE_POINT_MISSING"
  | "INVALID_COORDINATE"
  | "MAP_PROJECTION_FAILED"
  | "MANUAL_OVERRIDE_INVALID"
  | "CREST_ASSET_MISSING";

export type ResolvedCityGeo = {
  name: string;
  ags?: string;
  postcode: string;
  latitude: number;
  longitude: number;
  crestUrl?: string;
  status: GeoResolutionStatus;
  sourceVersion?: string;
};

export type GermanyMapFeature = {
  id: string;
  name: string;
  /** GeoJSON MultiPolygon / Polygon coordinates (lng,lat) */
  coordinates: number[][][] | number[][][][];
  type: "Polygon" | "MultiPolygon";
};
