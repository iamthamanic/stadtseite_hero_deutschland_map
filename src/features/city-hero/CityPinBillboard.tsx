/**
 * Screen-aligned pin + city name + crest as HTML (portal-friendly).
 * North or east of Berlin: name left of pin, crest right of name — clears the
 * header for coastal cities and keeps eastern labels from spilling off the map.
 * Location: src/features/city-hero/CityPinBillboard.tsx
 */
"use client";

import type { CityHeroCity } from "./heroVisualTypes";

type Props = {
  city: CityHeroCity;
  pinScale: number;
  /** Screen pixels per unscaled SVG user unit at the tip. */
  unit: number;
  pinFilter: string;
  pinFill: string;
  pinStroke: string;
  showLabel: boolean;
  showCrest: boolean;
};

const PIN_PATH =
  "M0 0 L-9.5 -20.5 C-16 -30 -11 -46 0 -46 C11 -46 16 -30 9.5 -20.5 Z";

/** Geographic hinge for pin-label placement (Berlin centre). */
const BERLIN_LATITUDE = 52.52;
const BERLIN_LONGITUDE = 13.405;

export function isNorthOfBerlin(latitude: number): boolean {
  return latitude > BERLIN_LATITUDE;
}

export function isEastOfBerlin(longitude: number): boolean {
  return longitude > BERLIN_LONGITUDE;
}

/** Label sits left of the pin for cities north or east of Berlin. */
export function placeLabelBesidePin(
  latitude: number,
  longitude: number,
): boolean {
  return isNorthOfBerlin(latitude) || isEastOfBerlin(longitude);
}

export function CityPinBillboard({
  city,
  pinScale,
  unit,
  pinFilter,
  pinFill,
  pinStroke,
  showLabel,
  showCrest,
}: Props) {
  const s = (pinScale / 100) * unit;
  const crestOk = Boolean(showCrest && city.crestUrl);
  const label = city.name;
  const beside = placeLabelBesidePin(city.latitude, city.longitude);

  // The marker annotates the map, it does not compete with it. At the previous
  // sizes the name outweighed the whole silhouette it was pointing into.
  const crestPx = 21 * s;
  const pinW = 40 * s;
  const pinH = 52 * s;
  const fontPx = Math.max(12, 13 * s);

  return (
    <div
      data-city-marker="pin"
      data-city-pin-placement={beside ? "left" : "above"}
      style={{
        display: "flex",
        flexDirection: beside ? "row" : "column",
        alignItems: beside ? "flex-end" : "center",
        gap: beside ? 10 * s : 4 * s,
      }}
    >
      {(showLabel || crestOk) && (
        <div
          data-city-pin-label-cluster={beside ? "left" : "above"}
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 7 * s,
            // Beside: sit down at the tip, not at mid-pin. Northern cities put
            // the tip within ~30px of the site header, and a mid-pin label
            // floats over the navbar instead of over the coastline.
            marginBottom: beside ? pinH * 0.06 : 0,
          }}
        >
          {/* Beside (north/east of Berlin): Name then Crest (crest right of name).
              Above (south-west, incl. Berlin): Crest then Name. */}
          {beside ? (
            <>
              {showLabel ? (
                <CityNameLabel label={label} fontPx={fontPx} />
              ) : null}
              {crestOk ? (
                <CrestImage src={city.crestUrl!} size={crestPx} />
              ) : null}
            </>
          ) : (
            <>
              {crestOk ? (
                <CrestImage src={city.crestUrl!} size={crestPx} />
              ) : null}
              {showLabel ? (
                <CityNameLabel label={label} fontPx={fontPx} />
              ) : null}
            </>
          )}
        </div>
      )}

      <svg
        width={pinW}
        height={pinH}
        viewBox="-20 -50 40 52"
        overflow="visible"
        aria-hidden="true"
        data-city-pin-body-wrap="true"
        style={{
          display: "block",
          flexShrink: 0,
          filter: pinFilter !== "none" ? pinFilter : undefined,
        }}
      >
        <g className="map-pin-body" data-city-pin-body="true">
          <path
            d={PIN_PATH}
            fill={pinFill}
            stroke={pinStroke}
            strokeWidth={1}
            strokeLinejoin="round"
          />
          <ellipse
            cx={-3.5}
            cy={-32}
            rx={3.5}
            ry={6}
            fill="rgba(255,255,255,0.32)"
          />
          <circle cx={0} cy={-30} r={6.5} fill="#ffffff" />
          <circle cx={0} cy={-30} r={3.2} fill="rgba(229,57,53,0.25)" />
        </g>
      </svg>
    </div>
  );
}

function CityNameLabel({ label, fontPx }: { label: string; fontPx: number }) {
  return (
    <span
      data-city-pin-label={label}
      style={{
        display: "inline-block",
        color: "#f2f9ff",
        fontSize: fontPx,
        fontFamily: "system-ui, sans-serif",
        fontWeight: 600,
        lineHeight: 1.1,
        whiteSpace: "nowrap",
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        transform: "none",
        textShadow:
          "0 0 2px rgba(4,20,45,0.95), 0 1px 0 rgba(4,20,45,0.95), 0 -1px 0 rgba(4,20,45,0.95), 1px 0 0 rgba(4,20,45,0.95), -1px 0 0 rgba(4,20,45,0.95), 0 0 8px rgba(4,20,45,0.7)",
      }}
    >
      {label}
    </span>
  );
}

function CrestImage({ src, size }: { src: string; size: number }) {
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      data-city-crest="true"
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        flexShrink: 0,
      }}
    />
  );
}
