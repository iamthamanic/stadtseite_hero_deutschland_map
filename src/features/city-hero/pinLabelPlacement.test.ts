/**
 * Pin label placement geography (north of Hamburg → below).
 * Location: src/features/city-hero/pinLabelPlacement.test.ts
 */
import { describe, expect, it } from "vitest";
import {
  resolvePinLabelPlacement,
  isNorthOfHamburg,
} from "./pinLabelPlacement";

describe("resolvePinLabelPlacement", () => {
  it("puts Flensburg / Kiel below the pin", () => {
    expect(resolvePinLabelPlacement(54.78, 9.42)).toBe("below");
    expect(resolvePinLabelPlacement(54.32, 10.13)).toBe("below");
    expect(isNorthOfHamburg(54.78)).toBe(true);
  });

  it("keeps Hamburg and Bremen beside (left), not below", () => {
    expect(resolvePinLabelPlacement(53.55, 10.0)).toBe("left");
    expect(resolvePinLabelPlacement(53.08, 8.8)).toBe("left");
  });

  it("puts Dresden left (east of Berlin) and Munich above", () => {
    expect(resolvePinLabelPlacement(51.05, 13.74)).toBe("left");
    expect(resolvePinLabelPlacement(48.14, 11.58)).toBe("above");
  });
});
