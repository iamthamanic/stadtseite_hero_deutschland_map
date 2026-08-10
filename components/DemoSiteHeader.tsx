/**
 * Production-style two-tier site header for the city-hero demo shell.
 * Location: components/DemoSiteHeader.tsx
 */
"use client";

const CORAL = "#f06a4d";
const NAVY = "#0b2f5b";

const TOP_LINKS = ["Hilfe", "Magazin", "Über uns"] as const;
const MAIN_LINKS = [
  "Halteverbot",
  "Baustellenabsicherung",
  "Filmsetabsperrung",
  "Verkehrszeichenpläne",
] as const;

export function DemoSiteHeader() {
  return (
    <header className="relative z-[20] w-full" data-demo-site-header>
      {/* Top utility bar */}
      <div
        className="hidden justify-end gap-0 px-4 py-1 text-[11px] text-white md:flex lg:px-8"
        style={{ backgroundColor: NAVY }}
      >
        <nav className="flex items-center" aria-label="Hilfsnavigation">
          {TOP_LINKS.map((label, i) => (
            <span key={label} className="flex items-center">
              {i > 0 ? (
                <span className="mx-2 h-3 w-px bg-white/35" aria-hidden="true" />
              ) : null}
              <a
                href="#"
                className="px-1 opacity-90 transition-opacity hover:opacity-100"
                onClick={(e) => e.preventDefault()}
              >
                {label}
              </a>
            </span>
          ))}
        </nav>
        <a
          href="#"
          className="ml-4 rounded px-3 py-1 text-[12px] font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: CORAL }}
          onClick={(e) => e.preventDefault()}
        >
          Für Gewerbekunden
        </a>
      </div>

      {/* Main nav */}
      <div className="flex items-center justify-between gap-4 bg-white px-4 py-1.5 shadow-sm lg:px-8">
        <a
          href="#"
          className="shrink-0 text-[1.1rem] font-bold tracking-tight"
          style={{ color: NAVY }}
          onClick={(e) => e.preventDefault()}
          aria-label="halteverbot123"
        >
          halteverbot
          <span style={{ color: CORAL }}>123</span>
        </a>

        <nav
          className="hidden items-center gap-6 text-[14px] font-medium text-slate-700 lg:flex"
          aria-label="Hauptnavigation"
        >
          {MAIN_LINKS.map((label) => (
            <a
              key={label}
              href="#"
              className="transition-colors hover:text-[#0b2f5b]"
              onClick={(e) => e.preventDefault()}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 text-[#0b2f5b]">
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            aria-label="Konto"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.2" />
              <path d="M5 19.2c1.4-3.2 3.8-4.8 7-4.8s5.6 1.6 7 4.8" />
            </svg>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            aria-label="Menü"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
