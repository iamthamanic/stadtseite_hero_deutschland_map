/**
 * Demo interactive shell: PLZ moves pin via lazily loaded client index.
 * Optional host chrome (nav/form) — off with showChrome={false} (`?chrome=0`).
 * Location: components/DemoCityHeroInteractive.tsx
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { CityHero } from "@/features/city-hero/CityHero";
import { DemoCityHeroContent } from "@components/DemoCityHeroContent";
import type {
  CityHeroCity,
  CityHeroVisualBlok,
} from "@/features/city-hero/heroVisualTypes";
import {
  loadPlzDemoLookup,
  lookupDemoPostcodeAsync,
} from "@/lib/geo/lookupDemoPostcode";

type Props = {
  initialCity: CityHeroCity;
  visual: CityHeroVisualBlok;
  defaultPhotoUrl?: string;
  /**
   * Host chrome (SiteHeader, H1, PriceForm). Demo-only scaffolding —
   * not part of Storyblok `city_hero_map_visual`. Default true.
   */
  showChrome?: boolean;
};

function normalizePlz(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 5);
}

export function DemoCityHeroInteractive({
  initialCity,
  visual,
  defaultPhotoUrl,
  showChrome = true,
}: Props) {
  const [city, setCity] = useState<CityHeroCity>(initialCity);
  const [plzStatus, setPlzStatus] = useState<"ok" | "missing" | "typing">(
    "ok",
  );
  const requestId = useRef(0);

  useEffect(() => {
    setCity(initialCity);
    setPlzStatus("ok");
  }, [
    initialCity.ags,
    initialCity.postcode,
    initialCity.latitude,
    initialCity.longitude,
    initialCity.name,
    initialCity.crestUrl,
  ]);

  // Warm the PLZ index after first paint so typing stays instant (chrome only).
  useEffect(() => {
    if (!showChrome) return;
    const warm = () => {
      void loadPlzDemoLookup().catch((err) => {
        console.error("[DemoCityHeroInteractive] PLZ preload failed", err);
      });
    };
    const ric = (
      window as Window & {
        requestIdleCallback?: (
          cb: () => void,
          opts?: { timeout: number },
        ) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;
    if (typeof ric === "function") {
      const id = ric(warm, { timeout: 2500 });
      return () => {
        (
          window as Window & { cancelIdleCallback?: (id: number) => void }
        ).cancelIdleCallback?.(id);
      };
    }
    const t = window.setTimeout(warm, 400);
    return () => window.clearTimeout(t);
  }, [showChrome]);

  function applyPlz(raw: string) {
    const plz = normalizePlz(raw);
    if (plz.length < 5) {
      setPlzStatus("typing");
      return;
    }

    const id = ++requestId.current;
    setPlzStatus("typing");

    void (async () => {
      try {
        const result = await lookupDemoPostcodeAsync(plz);
        if (id !== requestId.current) return;
        if (!result.ok) {
          setPlzStatus("missing");
          return;
        }

        setPlzStatus("ok");
        setCity({
          ...initialCity,
          ags: result.ags ?? undefined,
          postcode: result.postcode,
          latitude: result.lat,
          longitude: result.lng,
          name: result.cityName || initialCity.name,
          crestUrl: result.crestUrl || undefined,
        });
      } catch (err) {
        console.error("[DemoCityHeroInteractive] PLZ lookup failed", err);
        if (id === requestId.current) setPlzStatus("missing");
      }
    })();
  }

  return (
    <CityHero city={city} visual={visual} defaultPhotoUrl={defaultPhotoUrl}>
      {showChrome ? (
        <DemoCityHeroContent
          cityName={initialCity.name}
          primaryPostcode={city.postcode}
          plzStatus={plzStatus}
          onPlzChange={applyPlz}
        />
      ) : (
        <div
          className="pointer-events-none absolute inset-0"
          data-demo-chrome="off"
          aria-hidden="true"
        />
      )}
    </CityHero>
  );
}
