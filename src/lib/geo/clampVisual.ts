/**
 * Clamp and normalize Storyblok numeric / boolean visual fields.
 * Location: src/lib/geo/clampVisual.ts
 */

export type RawVisualFields = Record<string, unknown>;

export type ClampedVisualSettings = {
  visual_preset: "default" | "photo_focus" | "map_focus" | "subtle" | "custom";
  enable_custom_settings: boolean;
  background_tone: string;
  desktop_show_photo: boolean;
  desktop_show_map: boolean;
  mobile_show_photo: boolean;
  mobile_show_map: boolean;
  left_image: string | null;
  image_position_x: number;
  image_position_y: number;
  image_scale: number;
  image_width: number;
  image_opacity: number;
  image_fade_start: number;
  image_fade_strength: number;
  image_fade_top: number;
  image_fade_bottom: number;
  map_position_x: number;
  map_position_y: number;
  map_scale: number;
  map_rotation: number;
  map_tilt_x: number;
  map_tilt_y: number;
  map_opacity: number;
  map_fade_left: number;
  map_fade_bottom: number;
  map_fade_strength: number;
  map_glow: number;
  map_blue_intensity: number;
  state_border_opacity: number;
  pin_scale: number;
  pin_glow: number;
  show_city_label: boolean;
  show_city_crest: boolean;
  /**
   * How the city name is rendered next to the pin.
   * - plain: white outlined text (legacy map label)
   * - ortsschild: yellow German town-entry sign, name only
   */
  city_label_style: "plain" | "ortsschild";
  mobile_image_position_x: number | null;
  mobile_image_position_y: number | null;
  mobile_image_scale: number | null;
  mobile_map_position_x: number | null;
  mobile_map_position_y: number | null;
  mobile_map_scale: number | null;
  mobile_map_rotation: number | null;
  mobile_map_opacity: number | null;
};

const PRESETS = new Set([
  "default",
  "photo_focus",
  "map_focus",
  "subtle",
  "custom",
]);

const LABEL_STYLES = new Set(["plain", "ortsschild"]);

function num(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  return fallback;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function optNum(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = num(value, Number.NaN);
  return Number.isFinite(n) ? n : null;
}

/**
 * Normalize CMS values; never trust raw Storyblok numbers.
 */
export function clampVisualSettings(
  raw: RawVisualFields | null | undefined,
): ClampedVisualSettings {
  const r = raw ?? {};
  const presetRaw = typeof r.visual_preset === "string" ? r.visual_preset : "default";
  const visual_preset = PRESETS.has(presetRaw)
    ? (presetRaw as ClampedVisualSettings["visual_preset"])
    : "default";

  const left =
    typeof r.left_image === "string"
      ? r.left_image
      : r.left_image &&
          typeof r.left_image === "object" &&
          "filename" in (r.left_image as object)
        ? String((r.left_image as { filename?: string }).filename ?? "")
        : null;

  return {
    visual_preset,
    enable_custom_settings: bool(r.enable_custom_settings, false),
    background_tone:
      typeof r.background_tone === "string" ? r.background_tone : "light_blue",
    desktop_show_photo: bool(r.desktop_show_photo, true),
    desktop_show_map: bool(r.desktop_show_map, true),
    mobile_show_photo: bool(r.mobile_show_photo, false),
    mobile_show_map: bool(r.mobile_show_map, true),
    left_image: left && left.length > 0 ? left : null,
    image_position_x: clamp(num(r.image_position_x, 50), 0, 100),
    image_position_y: clamp(num(r.image_position_y, 50), 0, 100),
    image_scale: clamp(num(r.image_scale, 100), 50, 200),
    image_width: clamp(num(r.image_width, 38), 10, 60),
    image_opacity: clamp(num(r.image_opacity, 100), 0, 100),
    image_fade_start: clamp(num(r.image_fade_start, 55), 0, 100),
    image_fade_strength: clamp(num(r.image_fade_strength, 100), 0, 100),
    image_fade_top: clamp(num(r.image_fade_top, 0), 0, 100),
    image_fade_bottom: clamp(num(r.image_fade_bottom, 0), 0, 100),
    map_position_x: clamp(num(r.map_position_x, 75), 0, 100),
    map_position_y: clamp(num(r.map_position_y, 45), 0, 100),
    map_scale: clamp(num(r.map_scale, 100), 40, 200),
    map_rotation: clamp(num(r.map_rotation, -8), -45, 45),
    map_tilt_x: clamp(num(r.map_tilt_x, 0), -70, 70),
    map_tilt_y: clamp(num(r.map_tilt_y, 0), -45, 45),
    map_opacity: clamp(num(r.map_opacity, 100), 0, 100),
    map_fade_left: clamp(num(r.map_fade_left, 35), 0, 100),
    map_fade_bottom: clamp(num(r.map_fade_bottom, 15), 0, 100),
    map_fade_strength: clamp(num(r.map_fade_strength, 100), 0, 100),
    map_glow: clamp(num(r.map_glow, 60), 0, 100),
    map_blue_intensity: clamp(num(r.map_blue_intensity, 70), 0, 100),
    state_border_opacity: clamp(num(r.state_border_opacity, 45), 0, 100),
    pin_scale: clamp(num(r.pin_scale, 100), 40, 200),
    pin_glow: clamp(num(r.pin_glow, 70), 0, 100),
    show_city_label: bool(r.show_city_label, true),
    show_city_crest: bool(r.show_city_crest, true),
    city_label_style: (() => {
      const raw =
        typeof r.city_label_style === "string" ? r.city_label_style : "plain";
      return LABEL_STYLES.has(raw)
        ? (raw as ClampedVisualSettings["city_label_style"])
        : "plain";
    })(),
    mobile_image_position_x: (() => {
      const v = optNum(r.mobile_image_position_x);
      return v === null ? null : clamp(v, 0, 100);
    })(),
    mobile_image_position_y: (() => {
      const v = optNum(r.mobile_image_position_y);
      return v === null ? null : clamp(v, 0, 100);
    })(),
    mobile_image_scale: (() => {
      const v = optNum(r.mobile_image_scale);
      return v === null ? null : clamp(v, 50, 200);
    })(),
    mobile_map_position_x: (() => {
      const v = optNum(r.mobile_map_position_x);
      return v === null ? null : clamp(v, 0, 100);
    })(),
    mobile_map_position_y: (() => {
      const v = optNum(r.mobile_map_position_y);
      return v === null ? null : clamp(v, 0, 100);
    })(),
    mobile_map_scale: (() => {
      const v = optNum(r.mobile_map_scale);
      return v === null ? null : clamp(v, 40, 200);
    })(),
    mobile_map_rotation: (() => {
      const v = optNum(r.mobile_map_rotation);
      return v === null ? null : clamp(v, -45, 45);
    })(),
    mobile_map_opacity: (() => {
      const v = optNum(r.mobile_map_opacity);
      return v === null ? null : clamp(v, 0, 100);
    })(),
  };
}
