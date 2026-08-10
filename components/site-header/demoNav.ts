/**
 * Default nav data matching hv123 preview-berlin / Storyblok global config.
 * Location: components/site-header/demoNav.ts
 */

import type { NavItem, TopBarLink } from "./types";

export const DEMO_NAV_ITEMS: NavItem[] = [
  { label: "Halteverbot", href: "#halteverbot" },
  { label: "Baustellenabsicherung", href: "#baustellenabsicherung" },
  { label: "Filmsetabsperrung", href: "#filmsetabsperrung" },
  { label: "Verkehrszeichenpläne", href: "#verkehrszeichenplaene" },
];

export const DEMO_TOPBAR_LINKS: TopBarLink[] = [
  { label: "Hilfe", href: "#hilfe" },
  { label: "Magazin", href: "#magazin" },
  { label: "Über uns", href: "#ueber-uns" },
  { label: "Für Gewerbekunden", href: "#gewerbekunden", highlight: true },
];
