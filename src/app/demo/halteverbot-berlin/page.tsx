/**
 * City demo Stadtseite — geo resolve via AGS → primary PLZ → marker.
 * Demo PLZ field moves the pin for testing (not production Storyblok behavior).
 * Query: ?ags=11000000&preset=map_focus&crest=0
 * Location: src/app/demo/halteverbot-berlin/page.tsx
 */
import { DemoCityHeroInteractive } from "@components/DemoCityHeroInteractive";
import citiesJson from "@/data/generated/cities.generated.json";
import pointsJson from "@/data/generated/postcode-points.generated.json";
import assetsJson from "@/data/generated/city-assets.generated.json";
import { resolveCityGeo } from "@/lib/geo/resolveCityGeo";
import type { CityAssetRecord, CityRecord, PostcodePoint } from "@/lib/geo/types";
import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";

type CitiesFile = { data: Record<string, CityRecord> };
type PointsFile = { data: Record<string, PostcodePoint> };
type AssetsFile = { data: Record<string, CityAssetRecord> };

const PRESETS = new Set([
  "default",
  "photo_focus",
  "map_focus",
  "subtle",
  "custom",
]);

const DEFAULT_AGS = "11000000";

type PageProps = {
  searchParams: Promise<{ preset?: string; crest?: string; ags?: string }>;
};

export default async function BerlinDemoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const cities = citiesJson as CitiesFile;
  const points = pointsJson as PointsFile;
  const assets = assetsJson as AssetsFile;

  const ags =
    params.ags && cities.data[params.ags] ? params.ags : DEFAULT_AGS;
  const cityRecord = cities.data[ags];

  const resolved = resolveCityGeo({
    cityName: cityRecord.name,
    storySlug: `halteverbot-${cityRecord.name.toLowerCase()}`,
    municipalityAgs: ags,
    primaryPostcode: cityRecord.primaryPostcode,
    cities: cities.data,
    postcodePoints: points.data,
    cityAssets: assets.data,
  });

  // Without ?preset=, use tuned custom art direction so Germany fits the hero.
  // With ?preset=map_focus|…, Storyblok-style presets still work.
  const useUrlPreset = Boolean(params.preset) && PRESETS.has(params.preset!);
  const visual_preset = (
    useUrlPreset ? params.preset! : "custom"
  ) as ClampedVisualSettings["visual_preset"];
  const showCrest = params.crest !== "0";

  return (
    <main className="h-[100dvh] max-h-[100dvh] overflow-hidden">
      <DemoCityHeroInteractive
        initialCity={{
          name: resolved.name,
          ags: resolved.ags,
          postcode: resolved.postcode,
          latitude: resolved.latitude,
          longitude: resolved.longitude,
          crestUrl: resolved.crestUrl,
        }}
        visual={{
          visual_preset,
          enable_custom_settings: visual_preset === "custom",
          show_city_label: true,
          show_city_crest: showCrest,
          desktop_show_photo: true,
          desktop_show_map: true,
          mobile_show_photo: true,
          mobile_show_map: true,
          image_width: 60,
          image_opacity: 100,
          image_fade_start: 36,
          image_fade_strength: 100,
          image_position_x: 22,
          image_position_y: 50,
          map_position_x: 84,
          map_position_y: 48,
          map_scale: 190,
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
        defaultPhotoUrl="/demo-hero-photo.png"
      />
    </main>
  );
}
