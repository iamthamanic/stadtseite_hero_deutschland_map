/**
 * MainNav — primary desktop nav (ported from hv123 navigation/MainNav).
 * Location: components/site-header/MainNav.tsx
 */
"use client";

import type { NavItem } from "./types";

type Props = {
  items: NavItem[];
};

export function MainNav({ items }: Props) {
  if (!items.length) return null;

  return (
    <div className="header__nav">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className={`header__nav-link${item.isActive ? " header__nav-link--active" : ""}`}
          onClick={(e) => e.preventDefault()}
        >
          {item.label}
        </a>
      ))}
    </div>
  );
}
