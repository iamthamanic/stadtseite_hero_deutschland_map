/**
 * CityHeroVisual prop contracts (Storyblok blok + resolved city).
 * Location: src/features/city-hero/heroVisual.types.ts — types only
 */
import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";

export type CityHeroCity = {
  name: string;
  ags?: string;
  postcode: string;
  latitude: number;
  longitude: number;
  crestUrl?: string;
};

export type CityHeroVisualBlok = Partial<ClampedVisualSettings> & {
  component?: string;
  _uid?: string;
};

export type CityHeroVisualProps = {
  visual: CityHeroVisualBlok;
  city: CityHeroCity;
  /** Global default photo when blok.left_image empty */
  defaultPhotoUrl?: string;
};
