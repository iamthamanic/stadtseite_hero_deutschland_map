/**
 * Visual presets for CityHeroVisual — art direction only, not geography.
 * Location: src/features/city-hero/heroVisualPresets.ts
 */
import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";

type PresetKey = ClampedVisualSettings["visual_preset"];

const PRESET_OVERRIDES: Record<
  Exclude<PresetKey, "custom">,
  Partial<ClampedVisualSettings>
> = {
  default: {
    map_rotation: -5,
    map_tilt_y: 4,
    map_tilt_x: 1,
    map_scale: 105,
    map_glow: 70,
    map_fade_left: 22,
    map_position_x: 84,
    map_position_y: 46,
  },
  photo_focus: {
    image_width: 55,
    image_opacity: 100,
    image_fade_start: 58,
    map_scale: 82,
    map_opacity: 80,
    map_rotation: -4,
    map_tilt_y: 3,
    map_glow: 45,
    pin_scale: 85,
    map_position_x: 84,
    map_position_y: 44,
  },
  map_focus: {
    image_width: 42,
    image_opacity: 72,
    image_fade_start: 40,
    map_scale: 110,
    map_opacity: 100,
    map_glow: 80,
    map_blue_intensity: 90,
    map_rotation: -5,
    map_tilt_y: 5,
    map_tilt_x: 1,
    map_position_x: 84,
    map_position_y: 46,
    pin_scale: 100,
    pin_glow: 80,
  },
  subtle: {
    map_glow: 28,
    map_opacity: 68,
    map_fade_left: 40,
    map_fade_strength: 100,
    map_blue_intensity: 55,
    map_rotation: -3,
    map_tilt_y: 2,
    map_scale: 92,
    map_position_x: 84,
    map_position_y: 44,
    pin_glow: 25,
    pin_scale: 85,
    image_fade_strength: 100,
    image_opacity: 85,
  },
};

/**
 * Merge preset defaults with clamped CMS values.
 * When enable_custom_settings or preset=custom, CMS values win fully.
 */
export function applyVisualPreset(
  settings: ClampedVisualSettings,
): ClampedVisualSettings {
  if (
    settings.visual_preset === "custom" ||
    settings.enable_custom_settings
  ) {
    return settings;
  }
  const overrides = PRESET_OVERRIDES[settings.visual_preset] ?? {};
  return { ...settings, ...overrides, visual_preset: settings.visual_preset };
}
