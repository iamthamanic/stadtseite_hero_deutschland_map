/**
 * Full-width hero photo layer that recedes into the map zone (reference look).
 * The photo never fades to nothing: a sharp copy cross-fades into a blurred,
 * desaturated copy, so the right half keeps depth instead of going flat navy.
 * Location: src/features/city-hero/HeroPhotoLayer.tsx
 */
"use client";

import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";
import { heroBlue } from "./heroPalette";

type Props = {
  visual: ClampedVisualSettings;
  photoUrl: string | null;
  isMobile?: boolean;
};

export function HeroPhotoLayer({ visual, photoUrl, isMobile = false }: Props) {
  // Full bleed, always. A layer narrower than the hero leaves a hard vertical
  // edge right where the map sits; the diagonal masks below decide where the
  // photo dissolves, never the element boundary.
  const widthPct = 100;

  if (!photoUrl) {
    return (
      <div
        className="absolute inset-y-0 left-0 pointer-events-none"
        style={{
          width: `${widthPct}%`,
          background:
            "linear-gradient(90deg, rgba(100,116,139,0.35), transparent)",
        }}
        aria-hidden="true"
      />
    );
  }

  const scale =
    (isMobile
      ? (visual.mobile_image_scale ?? visual.image_scale)
      : visual.image_scale) / 100;
  const posX = isMobile
    ? (visual.mobile_image_position_x ?? visual.image_position_x)
    : visual.image_position_x;
  const posY = isMobile
    ? (visual.mobile_image_position_y ?? visual.image_position_y)
    : visual.image_position_y;

  const fadeStart = visual.image_fade_start;
  const fadeStrength = visual.image_fade_strength / 100;
  // Stops are read straight off the reference: the street stays fully sharp to
  // roughly mid-frame and only then hands over. Scaling them by the layer width
  // (the previous approach) pulled the handover to ~12% and killed the photo.
  const stop = (pct: number) => Math.min(100, Math.max(0, pct));
  const solidUntil = stop(fadeStart + 10);
  const fadeMid = stop(fadeStart + 28 + 6 * fadeStrength);
  const fadeEnd = stop(fadeStart + 44 + 10 * fadeStrength);
  // Far right is flat deep navy in the reference, so the blurred copy has to
  // clear out too instead of leaving a smeared photo behind the map.
  const depthEnd = stop(fadeEnd + 14);
  // The wash trails the dissolve instead of leading it. Starting it ahead of
  // solidUntil tinted the still-sharp street behind the headline blue.
  const washStart = stop(fadeStart + 8);

  // Keep object-cover full-bleed: never scale below 1 (that letterboxes navy).
  // Soft vertical nudge via CMS `image_position_y` (50 ≈ ~28px down).
  const shiftPx = Math.max(0, Math.round(28 + (posY - 50) * 0.85));
  const coverScale = Math.max(scale, 1);

  const framing = {
    top: 0,
    height: `calc(100% + ${shiftPx}px)`,
    objectPosition: `${Math.max(0, posX * 0.45)}% 0%`,
    transformOrigin: "top center",
  } as const;

  // The sharp copy hands over to the blurred one across this ramp; the blurred
  // copy then dissolves into the deep navy field a little further right.
  const sharpMask = `linear-gradient(100deg, #000 0%, #000 ${solidUntil}%, rgba(0,0,0,0.5) ${fadeMid}%, transparent ${fadeEnd}%)`;
  const depthMask = `linear-gradient(100deg, #000 0%, #000 ${fadeMid}%, rgba(0,0,0,0.45) ${fadeEnd}%, transparent ${depthEnd}%)`;

  return (
    <div
      className="absolute inset-y-0 overflow-hidden pointer-events-none"
      style={{
        left: 0,
        width: `${widthPct}%`,
        opacity: visual.image_opacity / 100,
      }}
      aria-hidden="true"
    >
      {/* Depth copy: slightly oversized so the blur radius never exposes an edge. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl}
        alt=""
        className="absolute left-0 w-full object-cover"
        decoding="async"
        fetchPriority="low"
        style={{
          ...framing,
          transform: `translateY(${shiftPx}px) scale(${coverScale * 1.06})`,
          filter: "blur(5px) saturate(0.62) brightness(0.6)",
          WebkitMaskImage: depthMask,
          maskImage: depthMask,
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl}
        alt=""
        className="absolute left-0 w-full object-cover"
        decoding="async"
        fetchPriority="high"
        style={{
          ...framing,
          transform: `translateY(${shiftPx}px) scale(${coverScale})`,
          WebkitMaskImage: sharpMask,
          maskImage: sharpMask,
        }}
      />
      {/* Blue atmosphere over the receding half: tints the handover zone so the
          photo cools into the field instead of just getting darker. */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(100deg, transparent 0%, transparent ${washStart}%, ${heroBlue(
            "deep",
            0.38,
          )} ${stop(washStart + 22)}%, ${heroBlue("abyss", 0.74)} ${stop(
            washStart + 42,
          )}%, ${heroBlue("abyss", 0.95)} ${stop(washStart + 58)}%)`,
        }}
      />
    </div>
  );
}
