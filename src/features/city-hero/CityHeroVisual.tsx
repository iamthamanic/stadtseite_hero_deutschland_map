/**
 * Layered city hero visual (photo + map). Content/form stay outside this block.
 * Reference: wide street photo dissolves into navy grid; large neon Germany map right.
 * Location: src/features/city-hero/CityHeroVisual.tsx
 */
"use client";

import { useEffect, useState } from "react";
import { clampVisualSettings } from "@/lib/geo/clampVisual";
import { heroBlue } from "./heroPalette";
import { applyVisualPreset } from "./heroVisualPresets";
import type { CityHeroVisualProps } from "./heroVisualTypes";
import { HeroPhotoLayer } from "./HeroPhotoLayer";
import { GermanyMap } from "@/features/city-hero-map/GermanyMap";

function useIsMobile(breakpoint = 768): boolean {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const apply = () => setMobile(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [breakpoint]);
  return mobile;
}

/** Left dissolve for the navy map-zone — extremely long ramp. A short ramp
    reads as a hard vertical seam through the translucent Germany map. */
const MAP_ZONE_MASK =
  "linear-gradient(100deg, transparent 0%, transparent 28%, rgba(0,0,0,0.03) 40%, rgba(0,0,0,0.1) 52%, rgba(0,0,0,0.24) 62%, rgba(0,0,0,0.45) 72%, rgba(0,0,0,0.68) 82%, rgba(0,0,0,0.88) 92%, #000 100%)";

/**
 * z-index 1 visual plane behind existing hero content (PRD §4).
 */
export function CityHeroVisual({
  visual,
  city,
  defaultPhotoUrl,
}: CityHeroVisualProps) {
  const isMobile = useIsMobile();
  const settings = applyVisualPreset(clampVisualSettings(visual));

  const showPhoto = isMobile
    ? settings.mobile_show_photo
    : settings.desktop_show_photo;
  const showMap = isMobile
    ? settings.mobile_show_map
    : settings.desktop_show_map;

  const photoUrl = settings.left_image ?? defaultPhotoUrl ?? null;

  return (
    <div
      className="absolute inset-0 z-[1] overflow-hidden"
      data-city-hero-visual
      data-preset={settings.visual_preset}
      style={{
        // Deep cobalt field the photo dissolves into. Sampled off the
        // reference: the map zone sits near-black navy, lifted slightly at the
        // top where the sky still carries light.
        background: `linear-gradient(160deg, ${heroBlue("deep", 0.9)} 0%, ${heroBlue(
          "deep",
          0.6,
        )} 34%, ${heroBlue("abyss", 0.92)} 74%, ${heroBlue("abyss")} 100%)`,
      }}
    >
      {showPhoto ? (
        <HeroPhotoLayer
          visual={settings}
          photoUrl={photoUrl}
          isMobile={isMobile}
        />
      ) : null}

      {/* Dot grid only on the far right — separate, later fade so it never
          draws a hard vertical seam through the map. */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-[55%]"
        style={{
          backgroundImage: `
            radial-gradient(circle, ${heroBlue("neon", 0.16)} 0.9px, transparent 1.2px),
            linear-gradient(to right, ${heroBlue("bright", 0.075)} 1px, transparent 1px),
            linear-gradient(to bottom, ${heroBlue("bright", 0.075)} 1px, transparent 1px)
          `,
          backgroundSize: "26px 26px, 52px 52px, 52px 52px",
          maskImage:
            "linear-gradient(100deg, transparent 0%, transparent 35%, rgba(0,0,0,0.35) 60%, #000 100%)",
          WebkitMaskImage:
            "linear-gradient(100deg, transparent 0%, transparent 35%, rgba(0,0,0,0.35) 60%, #000 100%)",
        }}
        aria-hidden="true"
      />

      {/* Atmospheric blue bloom behind map */}
      <div
        className="pointer-events-none absolute inset-y-[6%] right-0 w-[58%]"
        style={{
          background: `radial-gradient(ellipse 58% 70% at 78% 48%, ${heroBlue(
            "bright",
            0.3,
          )} 0%, ${heroBlue("deep", 0.1)} 48%, transparent 72%)`,
        }}
        aria-hidden="true"
      />

      {showMap ? (
        <GermanyMap city={city} visual={settings} isMobile={isMobile} />
      ) : null}

      {/* Corner vignette: the reference darkens hard toward the bottom-right so
          the glowing silhouette keeps its contrast against the field. */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-[52%]"
        style={{
          background: `radial-gradient(ellipse 90% 80% at 18% 30%, transparent 40%, ${heroBlue(
            "abyss",
            0.55,
          )} 100%)`,
          maskImage: MAP_ZONE_MASK,
          WebkitMaskImage: MAP_ZONE_MASK,
        }}
        aria-hidden="true"
      />
    </div>
  );
}
