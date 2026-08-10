/**
 * CityHero shell: full-bleed visual + one-viewport content stack (no hero scroll).
 * Location: src/features/city-hero/CityHero.tsx
 */
"use client";

import type { ReactNode } from "react";
import { CityHeroVisual } from "./CityHeroVisual";
import type { CityHeroCity, CityHeroVisualBlok } from "./heroVisualTypes";

type Props = {
  visual: CityHeroVisualBlok;
  city: CityHeroCity;
  defaultPhotoUrl?: string;
  children: ReactNode;
};

/**
 * Visual is edge-to-edge; children fill exactly one viewport (nav + copy + form).
 * Always locked to 100dvh — never grows past the window (no page scroll for the hero).
 */
export function CityHero({ visual, city, defaultPhotoUrl, children }: Props) {
  return (
    <section className="relative isolate h-[100dvh] max-h-[100dvh] w-full overflow-hidden">
      <CityHeroVisual
        visual={visual}
        city={city}
        defaultPhotoUrl={defaultPhotoUrl}
      />
      <div className="relative z-[2] flex h-full min-h-0 w-full flex-col">
        {children}
      </div>
    </section>
  );
}
