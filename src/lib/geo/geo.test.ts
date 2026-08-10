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
import { lookupInData } from "./lookupDemoPostcode";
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

describe("lookupInData", () => {
  it("resolves Berlin Mitte sync", () => {
    const hit = lookupInData(
      {
        "10115": [
          52.53,
          13.38,
          "Berlin",
          "11000000",
          "/assets/city-crests/11000000.svg",
        ],
      },
      "10115",
    );
    expect(hit.ok).toBe(true);
    if (!hit.ok) return;
    expect(hit.cityName).toBe("Berlin");
    expect(hit.lat).toBeGreaterThan(52);
    expect(hit.lng).toBeGreaterThan(13);
  });

  it("rejects invalid and unknown PLZ", () => {
    const invalid = lookupInData({}, "12");
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.error).toBe("invalid_plz");

    const missing = lookupInData({}, "00000");
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error).toBe("not_found");
  });
});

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

  it("accepts city_label_style ortsschild and falls back on unknown", () => {
    expect(
      clampVisualSettings({ city_label_style: "ortsschild" }).city_label_style,
    ).toBe("ortsschild");
    expect(
      clampVisualSettings({ city_label_style: "neon" }).city_label_style,
    ).toBe("plain");
    expect(clampVisualSettings({}).city_label_style).toBe("plain");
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

  it("matches city names ignoring Destatis suffixes", () => {
    const r = resolveCityGeo({
      cityName: "Berlin",
      cities: {
        "11000000": {
          ags: "11000000",
          name: "Berlin, Stadt",
          stateCode: "11",
          primaryPostcode: "10178",
        },
      },
      postcodePoints: points,
    });
    expect(r.ags).toBe("11000000");
    expect(r.postcode).toBe("10178");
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
