/**
 * Unit tests: clamp, resolve, polygon selection, projection.
 * Location: src/lib/geo/geo.test.ts
 */
import { describe, expect, it } from "vitest";
import { clampVisualSettings } from "./clampVisual";
import { selectPrimaryPolygon, polygonArea } from "./polygonMath";
import {
  CityHeroGeoError,
  resolveCityGeo,
} from "./resolveCityGeo";
import {
  getMapProjection,
  projectLocation,
  resetProjectionCache,
} from "@/features/city-hero-map/mapProjection";
import type { FeatureCollection, Polygon } from "geojson";

const cities = {
  "11000000": {
    ags: "11000000",
    name: "Berlin",
    stateCode: "BE",
    primaryPostcode: "10178",
  },
};

const points = {
  "10178": {
    postcode: "10178",
    lat: 52.52,
    lng: 13.4,
    source: "seed",
    sourceVersion: "1",
    method: "seed" as const,
  },
};

describe("clampVisualSettings", () => {
  it("clamps opacity and rejects unknown preset", () => {
    const v = clampVisualSettings({
      visual_preset: "nope",
      map_opacity: 999,
      image_opacity: -10,
    });
    expect(v.visual_preset).toBe("default");
    expect(v.map_opacity).toBe(100);
    expect(v.image_opacity).toBe(0);
  });
});

describe("resolveCityGeo", () => {
  it("resolves Berlin via AGS + postcode point", () => {
    const r = resolveCityGeo({
      cityName: "Berlin",
      municipalityAgs: "11000000",
      cities,
      postcodePoints: points,
    });
    expect(r.latitude).toBe(52.52);
    expect(r.status).toBe("resolved");
  });

  it("honors manual override", () => {
    const r = resolveCityGeo({
      cityName: "Example",
      manualGeoOverride: true,
      manualLatitude: 52.5,
      manualLongitude: 13.4,
      cities: {},
      postcodePoints: {},
    });
    expect(r.status).toBe("manual");
  });

  it("does not guess when city missing", () => {
    expect(() =>
      resolveCityGeo({
        cityName: "Nowhere",
        cities: {},
        postcodePoints: {},
      }),
    ).toThrow(CityHeroGeoError);
  });
});

describe("polygonMath", () => {
  it("picks largest MultiPolygon component", () => {
    const small: number[][][] = [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ];
    const large: number[][][] = [
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
        [0, 0],
      ],
    ];
    expect(polygonArea(large)).toBeGreaterThan(polygonArea(small));
    const primary = selectPrimaryPolygon("MultiPolygon", [small, large]);
    expect(primary).toBe(large);
  });
});

describe("mapProjection", () => {
  it("projects finite coordinates inside viewBox-ish range", () => {
    resetProjectionCache();
    const fc: FeatureCollection<Polygon> = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [5.8, 47.2],
                [15.1, 47.2],
                [15.1, 55.1],
                [5.8, 55.1],
                [5.8, 47.2],
              ],
            ],
          },
        },
      ],
    };
    const proj = getMapProjection(fc);
    const [x, y] = projectLocation(13.4, 52.52, proj);
    expect(Number.isFinite(x)).toBe(true);
    expect(Number.isFinite(y)).toBe(true);
  });
});
