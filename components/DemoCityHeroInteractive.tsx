/**
 * Demo interactive shell: PLZ moves pin; shows city name + local crest.
 * Location: components/DemoCityHeroInteractive.tsx
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { CityHero } from "@/features/city-hero/CityHero";
import { DemoCityHeroContent } from "@components/DemoCityHeroContent";
import type { CityHeroCity, CityHeroVisualBlok } from "@/features/city-hero/heroVisualTypes";

type Props = {
  initialCity: CityHeroCity;
  visual: CityHeroVisualBlok;
  defaultPhotoUrl?: string;
};

type PlzApiOk = {
  ok: true;
  postcode: string;
  lat: number;
  lng: number;
  cityName?: string | null;
  ags?: string | null;
  crestUrl?: string | null;
};

type PlzApiErr = { ok: false; error: string };

function normalizePlz(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 5);
}

export function DemoCityHeroInteractive({
  initialCity,
  visual,
  defaultPhotoUrl,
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
        const res = await fetch(`/api/demo/postcode?plz=${plz}`);
        if (id !== requestId.current) return;

        if (!res.ok) {
          setPlzStatus("missing");
          return;
        }

        const json = (await res.json()) as PlzApiOk | PlzApiErr;
        if (id !== requestId.current) return;
        if (!json.ok) {
          setPlzStatus("missing");
          return;
        }

        setPlzStatus("ok");
        setCity({
          ...initialCity,
          ags: json.ags ?? undefined,
          postcode: json.postcode,
          latitude: json.lat,
          longitude: json.lng,
          // Prefer resolved locality name for any PLZ — never show PLZ as label
          name: json.cityName || initialCity.name,
          crestUrl: json.crestUrl || undefined,
        });
      } catch (err) {
        console.error("[DemoCityHeroInteractive] PLZ lookup failed", err);
        if (id === requestId.current) setPlzStatus("missing");
      }
    })();
  }

  return (
    <CityHero city={city} visual={visual} defaultPhotoUrl={defaultPhotoUrl}>
      <DemoCityHeroContent
        cityName={initialCity.name}
        pinCityName={city.name}
        primaryPostcode={city.postcode}
        pinPostcode={city.postcode}
        plzStatus={plzStatus}
        onPlzChange={applyPlz}
      />
    </CityHero>
  );
}
