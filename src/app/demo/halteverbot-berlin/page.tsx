/**
 * City demo Stadtseite — geo resolve via AGS → primary PLZ → marker.
 * Demo PLZ field moves the pin for testing (not production Storyblok behavior).
 * Query:
 *   ?ags=11000000&preset=map_focus&crest=0&label=plain|ortsschild
 *   &chrome=0  → Storyblok-block only (no nav / H1 / form)
 * Location: src/app/demo/halteverbot-berlin/page.tsx
 */
import { DemoCityHeroInteractive } from "@components/DemoCityHeroInteractive";
import citiesJson from "@/data/generated/cities.generated.json";
import { lookupDemoPostcode } from "@/lib/geo/lookupDemoPostcode.server";
import type { CityRecord } from "@/lib/geo/types";
import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";

type CitiesFile = { data: Record<string, CityRecord> };

const PRESETS = new Set([
  "default",
  "photo_focus",
  "map_focus",
  "subtle",
  "custom",
]);

const LABEL_STYLES = new Set(["plain", "ortsschild"]);

const DEFAULT_AGS = "11000000";

type PageProps = {
  searchParams: Promise<{
    preset?: string;
    crest?: string;
    ags?: string;
    /** Quick A/B: plain (white map text) | ortsschild (yellow town sign). */
    label?: string;
    /**
     * Host chrome: omit or any value except "0" = nav + H1 + form (default).
     * chrome=0 = CityHeroVisual only (Storyblok block preview).
     */
    chrome?: string;
  }>;
};

export default async function BerlinDemoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const cities = citiesJson as CitiesFile;

  const ags =
    params.ags && cities.data[params.ags] ? params.ags : DEFAULT_AGS;
  const cityRecord = cities.data[ags];

  const hit = lookupDemoPostcode(cityRecord.primaryPostcode);
  if (!hit.ok) {
    throw new Error(
      `[CITY_HERO_GEO_ERROR] DEMO_POSTCODE_MISSING ${cityRecord.primaryPostcode}`,
    );
  }

  // Without ?preset=, use tuned custom art direction so Germany fits the hero.
  // With ?preset=map_focus|…, Storyblok-style presets still work.
  const useUrlPreset = Boolean(params.preset) && PRESETS.has(params.preset!);
  const visual_preset = (
    useUrlPreset ? params.preset! : "custom"
  ) as ClampedVisualSettings["visual_preset"];
  const showCrest = params.crest !== "0";
  // Default the demo to the Ortsschild so we can judge it live; flip back with
  // ?label=plain without touching art-direction values.
  const city_label_style = (
    params.label && LABEL_STYLES.has(params.label)
      ? params.label
      : "ortsschild"
  ) as ClampedVisualSettings["city_label_style"];
  const showChrome = params.chrome !== "0";

  return (
    <main
      className="h-[100dvh] max-h-[100dvh] overflow-hidden"
      data-demo-chrome={showChrome ? "on" : "off"}
    >
      {/* Warm map geometry early — parallel to JS hydration. */}
      <link
        rel="preload"
        href="/data/germany-map.generated.json"
        as="fetch"
        crossOrigin="anonymous"
      />
      {showChrome ? (
        <link
          rel="preload"
          href="/data/plz-demo-lookup.generated.json"
          as="fetch"
          crossOrigin="anonymous"
        />
      ) : null}
      <link
        rel="preload"
        href="/demo-hero-photo.jpg"
        as="image"
        type="image/jpeg"
      />
      <DemoCityHeroInteractive
        initialCity={{
          name: hit.cityName || cityRecord.name,
          ags: hit.ags ?? cityRecord.ags,
          postcode: hit.postcode,
          latitude: hit.lat,
          longitude: hit.lng,
          crestUrl: hit.crestUrl || undefined,
        }}
        visual={{
          visual_preset,
          enable_custom_settings: visual_preset === "custom",
          show_city_label: true,
          show_city_crest: showCrest,
          city_label_style,
          desktop_show_photo: true,
          desktop_show_map: true,
          mobile_show_photo: true,
          mobile_show_map: true,
          image_width: 60,
          image_opacity: 100,
          image_fade_start: 36,
          image_fade_strength: 100,
          image_scale: 100,
          image_position_x: 22,
          image_position_y: 50,
          map_position_x: 84,
          map_position_y: 30,
          map_scale: 165,
          map_opacity: 100,
          map_glow: 100,
          map_blue_intensity: 100,
          map_fade_left: 8,
          map_rotation: 6,
          map_tilt_y: 0,
          map_tilt_x: 60,
          state_border_opacity: 100,
          pin_scale: 105,
          pin_glow: 85,
        }}
        defaultPhotoUrl="/demo-hero-photo.jpg"
        showChrome={showChrome}
      />
    </main>
  );
}
