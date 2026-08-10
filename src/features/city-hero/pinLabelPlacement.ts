/**
 * Geographic rules for city-pin label placement.
 * Location: src/features/city-hero/pinLabelPlacement.ts
 */

export type PinLabelPlacement = "left" | "above" | "below";

/** Geographic hinges for pin-label placement. */
const BERLIN_LATITUDE = 52.52;
const BERLIN_LONGITUDE = 13.405;
/** Hamburg centre — north of this, beside labels collide with the top navbar. */
const HAMBURG_LATITUDE = 53.55;

export function isNorthOfBerlin(latitude: number): boolean {
  return latitude > BERLIN_LATITUDE;
}

export function isNorthOfHamburg(latitude: number): boolean {
  return latitude > HAMBURG_LATITUDE;
}

export function isEastOfBerlin(longitude: number): boolean {
  return longitude > BERLIN_LONGITUDE;
}

/**
 * Resolve pin label placement from geography.
 * North of Hamburg always stacks the label under the pin tip.
 */
export function resolvePinLabelPlacement(
  latitude: number,
  longitude: number,
): PinLabelPlacement {
  if (isNorthOfHamburg(latitude)) return "below";
  if (isNorthOfBerlin(latitude) || isEastOfBerlin(longitude)) return "left";
  return "above";
}

/** True when the label sits left of the pin. */
export function placeLabelBesidePin(
  latitude: number,
  longitude: number,
): boolean {
  return resolvePinLabelPlacement(latitude, longitude) === "left";
}
