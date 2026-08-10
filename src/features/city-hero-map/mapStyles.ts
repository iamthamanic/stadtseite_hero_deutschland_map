/**
 * Map visual style tokens — holographic neon Germany (reference art).
 * Colors come from the hero palette; CMS values only modulate intensity.
 * Every value must be applied via a `style` prop — SVG attributes ignore var().
 * Location: src/features/city-hero-map/mapStyles.ts
 */
import { heroBlue } from "@/features/city-hero/heroPalette";

export type MapStyleInput = {
  map_blue_intensity: number;
  state_border_opacity: number;
  map_glow: number;
  pin_glow: number;
};

export type MapFillStop = { offset: string; color: string };

export function mapStyles(input: MapStyleInput) {
  const blue = input.map_blue_intensity / 100;
  const border = input.state_border_opacity / 100;
  const glow = input.map_glow / 100;
  const pinGlow = input.pin_glow / 100;

  return {
    /**
     * Opaque body, deliberately darker than the borders. In the reference the
     * map reads as a lit wireframe: a deep cobalt sheet whose edges are the
     * only bright thing. A bright fill flattens the whole silhouette.
     */
    fillStops: [
      { offset: "0%", color: heroBlue("shelf", 0.94 + blue * 0.06) },
      { offset: "45%", color: heroBlue("field", 0.94 + blue * 0.06) },
      { offset: "100%", color: heroBlue("field", 0.9 + blue * 0.1) },
    ] satisfies MapFillStop[],

    /**
     * Bloom is a separate pass *behind* the body: a fat blurred outline that
     * spills onto the background. Blurring the whole group instead (the old
     * approach) softened fill, mesh and pin along with the rim.
     */
    bloomStroke: heroBlue("bright", 0.6 + glow * 0.4),
    bloomWidth: 7 + glow * 9,
    bloomBlur: 8 + glow * 10,

    /**
     * Second, tighter bloom keeps the halo bright right at the edge. It stays
     * azure: a white inner bloom fattens the outline into a rubber tube and
     * loses the coastline detail the reference keeps.
     */
    coreBloomStroke: heroBlue("bright", 0.8 + glow * 0.2),
    coreBloomWidth: 2.6 + glow * 1.8,
    coreBloomBlur: 1.8 + glow * 2,

    /** Crisp rim on top of the body — never filtered. */
    rimStroke: heroBlue("neon", 0.9 + glow * 0.1),
    rimWidth: 1.05,

    /**
     * State borders carry the same light as the outer rim: they get their own
     * blurred pass plus a crisp core, otherwise the interior goes dead flat.
     */
    stateGlowStroke: heroBlue("bright", 0.34 + border * 0.3),
    stateGlowWidth: 1.8 + border * 1.4,
    stateGlowBlur: 1.8 + glow * 1.6,
    // Blue core, not white: white state borders turn the body into a jigsaw
    // puzzle and steal the outer rim's job of being the brightest line.
    stroke: heroBlue("bright", 0.55 + border * 0.4),
    strokeWidth: 0.5,

    meshStroke: heroBlue("bright", 0.34 + glow * 0.3),
    meshDot: heroBlue("neon", 0.5),
    meshDotBright: heroBlue("neon", 0.95),

    /** Separates the silhouette from the field without darkening it. */
    dropShadow: `drop-shadow(0 16px 30px rgb(var(--hero-blue-abyss-rgb) / ${
      0.5 + glow * 0.25
    }))`,

    /** Thin side wall under the map — reads as sheet thickness, not a slab. */
    extrudeFill: heroBlue("abyss", 0.9),
    extrudeEdge: heroBlue("bright", 0.55),

    pinFilter:
      pinGlow > 0.05
        ? `drop-shadow(0 0 ${8 + pinGlow * 16}px rgba(255, 40, 40, ${0.55 + pinGlow * 0.35}))`
        : "none",
    pinFill: "#e53935",
    pinStroke: "#7a1210",
    radarStroke: heroBlue("neon", 0.85 + pinGlow * 0.15),
  };
}
