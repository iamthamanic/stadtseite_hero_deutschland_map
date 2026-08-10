/**
 * Types for production-style site header (ported from hv123-website-bp7 navigation).
 * Location: components/site-header/types.ts
 */

export type NavItem = {
  label: string;
  href: string;
  isActive?: boolean;
};

export type TopBarLink = {
  label: string;
  href: string;
  highlight?: boolean;
};

export type SiteHeaderProps = {
  topBarLinks?: TopBarLink[];
  navItems?: NavItem[];
  logoSrc?: string;
  logoAlt?: string;
  personIconSrc?: string;
  heroMode?: boolean;
};
