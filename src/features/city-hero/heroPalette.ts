/**
 * Hero blue palette accessor — single source of truth lives in src/app/globals.css.
 * Tokens are RGB triplets so every layer can modulate alpha without new colors.
 * Location: src/features/city-hero/heroPalette.ts
 */

const HERO_BLUE_TOKEN = {
  /** Darkest background floor — never go below this into black. */
  abyss: "--hero-blue-abyss-rgb",
  /** Far-right navy field behind the map. */
  deep: "--hero-blue-deep-rgb",
  /** Map interior base fill. */
  field: "--hero-blue-field-rgb",
  /** Map interior highlight, used for the northern half of the fill ramp. */
  shelf: "--hero-blue-shelf-rgb",
  /** Bright royal blue for grid glow and bloom. */
  bright: "--hero-blue-bright-rgb",
  /** Light cyan for line highlights, mesh and radar. */
  neon: "--hero-blue-neon-rgb",
  /** Atmospheric haze — lifts midtones without deepening the blue. */
  mist: "--hero-blue-mist-rgb",
} as const;

export type HeroBlueTone = keyof typeof HERO_BLUE_TOKEN;

/**
 * CSS color for a palette tone.
 *
 * SVG presentation attributes do not resolve `var()`, so the result must be
 * applied through a `style` prop (or regular CSS), never as `fill="…"`.
 */
export function heroBlue(tone: HeroBlueTone, alpha = 1): string {
  const token = `var(${HERO_BLUE_TOKEN[tone]})`;
  return alpha >= 1 ? `rgb(${token})` : `rgb(${token} / ${alpha})`;
}
