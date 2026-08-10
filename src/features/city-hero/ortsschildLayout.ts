/**
 * Ortsschild plate geometry: hug text width (real sign proportions),
 * max-width cap for long names, mild type boost for short names.
 * Location: src/features/city-hero/ortsschildLayout.ts
 */

/** Split / fit budget — names longer than this prefer 2 lines when possible. */
export const ORTSSCHILD_TARGET_CHARS = 10;
/** Mild boost for short names (plate still hugs the glyphs). */
export const ORTSSCHILD_MAX_BOOST = 1.12;
/** Floor when a long single line must still fit inside max plate. */
export const ORTSSCHILD_MIN_SCALE = 0.78;
/** Max inner plate width in multiples of base `fontPx` (banner ceiling). */
export const ORTSSCHILD_MAX_PLATE_EM = 7;

export type OrtsschildLayout = {
  lines: [string] | [string, string];
  twoLine: boolean;
  /** Fitted font size in px. */
  size: number;
  /** Ceiling only — plate hugs text up to this width. */
  maxPlateInnerWidth: number;
  padX: number;
  padY: number;
  yellowGap: number;
  outerBorder: number;
  innerBorder: number;
  outerRadius: number;
  innerRadius: number;
};

/**
 * Prefer a balanced two-line split once the name would stretch the plate.
 * Splits on spaces first, then hyphens. No invented hyphenation.
 */
export function splitOrtsschildName(name: string): [string] | [string, string] {
  const trimmed = name.trim();
  if (trimmed.length <= ORTSSCHILD_TARGET_CHARS) return [trimmed];

  const spaceParts = trimmed.split(/\s+/).filter(Boolean);
  if (spaceParts.length > 1) {
    return balanceParts(spaceParts, " ");
  }

  const hyphenParts = trimmed.split("-").filter(Boolean);
  if (hyphenParts.length > 1) {
    const [top, bottom] = balanceParts(hyphenParts, "-");
    return [`${top}-`, bottom.startsWith("-") ? bottom.slice(1) : bottom];
  }

  return [trimmed];
}

function balanceParts(
  parts: string[],
  joiner: " " | "-",
): [string, string] {
  let bestAt = 1;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let i = 1; i < parts.length; i += 1) {
    const top = parts.slice(0, i).join(joiner);
    const bottom = parts.slice(i).join(joiner);
    const balance = Math.abs(top.length - bottom.length);
    const stub = Math.min(top.length, bottom.length) < 3 ? 8 : 0;
    const score = balance + stub;
    if (score < bestScore) {
      bestScore = score;
      bestAt = i;
    }
  }
  return [
    parts.slice(0, bestAt).join(joiner),
    parts.slice(bestAt).join(joiner),
  ];
}

/** Mild type scale: short names larger, long names smaller — plate still hugs. */
export function fitOrtsschildScale(lines: readonly string[]): number {
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const raw = ORTSSCHILD_TARGET_CHARS / longest;
  return Math.min(ORTSSCHILD_MAX_BOOST, Math.max(ORTSSCHILD_MIN_SCALE, raw));
}

export function layoutOrtsschild(
  name: string,
  fontPx: number,
): OrtsschildLayout {
  const lines = splitOrtsschildName(name);
  const twoLine = lines.length === 2;
  const scale = fitOrtsschildScale(lines);
  const size = fontPx * scale * (twoLine ? 0.94 : 1);
  const maxPlateInnerWidth = fontPx * ORTSSCHILD_MAX_PLATE_EM;
  const padX = Math.max(5, size * 0.32);
  const padY = Math.max(5, size * (twoLine ? 0.28 : 0.36));
  const yellowGap = Math.max(2.5, size * 0.14);
  const outerBorder = 1;
  const innerBorder = Math.max(1.5, size * 0.1);
  const outerRadius = Math.max(3.5, size * 0.18);
  const innerRadius = Math.max(2, size * 0.1);

  return {
    lines,
    twoLine,
    size,
    maxPlateInnerWidth,
    padX,
    padY,
    yellowGap,
    outerBorder,
    innerBorder,
    outerRadius,
    innerRadius,
  };
}
