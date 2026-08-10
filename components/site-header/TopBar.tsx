/**
 * TopBar — secondary utility links (ported from hv123 navigation/TopBar).
 * Location: components/site-header/TopBar.tsx
 */
"use client";

import type { TopBarLink } from "./types";

type Props = {
  links: TopBarLink[];
};

export function TopBar({ links }: Props) {
  if (!links.length) return null;

  return (
    <div className="header__topbar">
      <div className="header__topbar-inner">
        <div className="header__topbar-links">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`header__topbar-link${
                link.highlight ? " header__topbar-link--highlight" : ""
              }`}
              onClick={(e) => e.preventDefault()}
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
