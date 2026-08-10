/**
 * CityHero shell: visual behind existing content + form (host site pattern).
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
 * Composes CityHeroVisual (z1) under semantic content (z2) and form (z3).
 */
export function CityHero({ visual, city, defaultPhotoUrl, children }: Props) {
  return (
    <section className="relative isolate min-h-[92vh] w-full">
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="relative min-h-[92vh]">
          <CityHeroVisual
            visual={visual}
            city={city}
            defaultPhotoUrl={defaultPhotoUrl}
          />
          <div className="relative z-[2]">{children}</div>
        </div>
      </div>
    </section>
  );
}
