/**
 * SiteHeader — production header from hv123-website-bp7 (no Storyblok wiring).
 * Location: components/site-header/SiteHeader.tsx
 */
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { TopBar } from "./TopBar";
import { MainNav } from "./MainNav";
import { DEMO_NAV_ITEMS, DEMO_TOPBAR_LINKS } from "./demoNav";
import type { SiteHeaderProps } from "./types";
import "../hv123-shell.css";

export function SiteHeader({
  topBarLinks = DEMO_TOPBAR_LINKS,
  navItems = DEMO_NAV_ITEMS,
  logoSrc = "/assets/images/logo-header.svg",
  logoAlt = "halteverbot123",
  personIconSrc = "/assets/icons/person.svg",
  heroMode = false,
}: SiteHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 992) setIsMenuOpen(false);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <header
      className={`header${heroMode ? " header--hero-mode" : ""}`}
      data-demo-site-header
    >
      <TopBar links={topBarLinks} />

      <nav className="header__navbar">
        <div className="header__logo-wrapper">
          <a
            href="#"
            className="header__logo"
            onClick={(e) => {
              e.preventDefault();
              setIsMenuOpen(false);
            }}
          >
            <Image
              src={logoSrc}
              alt={logoAlt}
              width={282}
              height={45}
              priority
            />
          </a>
        </div>

        <MainNav items={navItems} />

        <div className="header__actions">
          <button type="button" className="header__user-icon" aria-label="Konto">
            <Image src={personIconSrc} alt="" width={26} height={26} />
          </button>

          <button
            type="button"
            className={`header__mobile-menu${isMenuOpen ? " header__mobile-menu--open" : ""}`}
            aria-label={isMenuOpen ? "Menü schließen" : "Menü öffnen"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((prev) => !prev)}
          >
            <Image
              src={
                isMenuOpen
                  ? "/assets/icons/close.svg"
                  : "/assets/icons/mobile-menu.svg"
              }
              alt=""
              width={30}
              height={30}
            />
          </button>
        </div>
      </nav>

      {isMenuOpen ? (
        <div className="header__mobile-panel" role="dialog" aria-label="Menü">
          <button
            type="button"
            className="header__mobile-close"
            aria-label="Menü schließen"
            onClick={() => setIsMenuOpen(false)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <nav className="header__mobile-nav">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="header__mobile-nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  setIsMenuOpen(false);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {topBarLinks.length > 0 ? (
            <div className="header__mobile-toplinks">
              {topBarLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={`header__mobile-toplink${
                    link.highlight ? " header__mobile-toplink--highlight" : ""
                  }`}
                  onClick={(e) => {
                    e.preventDefault();
                    setIsMenuOpen(false);
                  }}
                >
                  {link.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {isMenuOpen ? (
        <div
          className="header__backdrop"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      ) : null}
    </header>
  );
}
