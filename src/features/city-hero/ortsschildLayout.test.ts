/**
 * Ortsschild hug-plate fit: short names compact, long names capped.
 * Location: src/features/city-hero/ortsschildLayout.test.ts
 */
import { describe, expect, it } from "vitest";
import {
  fitOrtsschildScale,
  layoutOrtsschild,
  splitOrtsschildName,
  ORTSSCHILD_MAX_BOOST,
  ORTSSCHILD_MIN_SCALE,
  ORTSSCHILD_MAX_PLATE_EM,
} from "./ortsschildLayout";

describe("splitOrtsschildName", () => {
  it("keeps short names on one line", () => {
    expect(splitOrtsschildName("Kiel")).toEqual(["Kiel"]);
    expect(splitOrtsschildName("Berlin")).toEqual(["Berlin"]);
  });

  it("splits hyphen and multi-word names", () => {
    expect(splitOrtsschildName("Annaberg-Buchholz")).toEqual([
      "Annaberg-",
      "Buchholz",
    ]);
    const frankfurt = splitOrtsschildName("Frankfurt am Main");
    expect(frankfurt).toHaveLength(2);
    expect(frankfurt.join(" ")).toContain("Frankfurt");
  });
});

describe("fitOrtsschildScale", () => {
  it("boosts short names up to the cap", () => {
    expect(fitOrtsschildScale(["Ulm"])).toBe(ORTSSCHILD_MAX_BOOST);
    expect(fitOrtsschildScale(["Kiel"])).toBe(ORTSSCHILD_MAX_BOOST);
  });

  it("shrinks long single lines toward the floor", () => {
    const scale = fitOrtsschildScale(["BadHonnefAmRheinXX"]);
    expect(scale).toBe(ORTSSCHILD_MIN_SCALE);
  });
});

describe("layoutOrtsschild", () => {
  it("caps plate width and boosts short-name type", () => {
    const fontPx = 14;
    const short = layoutOrtsschild("Berlin", fontPx);
    const long = layoutOrtsschild("Annaberg-Buchholz", fontPx);
    expect(short.maxPlateInnerWidth).toBe(fontPx * ORTSSCHILD_MAX_PLATE_EM);
    expect(long.maxPlateInnerWidth).toBe(short.maxPlateInnerWidth);
    expect(short.size).toBeGreaterThan(fontPx);
    expect(long.twoLine).toBe(true);
  });
});
