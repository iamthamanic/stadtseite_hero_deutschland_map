/**
 * Screen-aligned pin + city name + crest as HTML (portal-friendly).
 * Placement:
 * - north of Hamburg → label below pin (clears top navbar)
 * - north of Berlin (≤ Hamburg) or east of Berlin → label left of pin
 * - otherwise → label above pin
 * Label style is switchable: plain white map text or yellow German Ortsschild.
 * Location: src/features/city-hero/CityPinBillboard.tsx
 */
"use client";

import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";
import type { CityHeroCity } from "./heroVisualTypes";
import { resolvePinLabelPlacement } from "./pinLabelPlacement";
import { layoutOrtsschild } from "./ortsschildLayout";

export type { PinLabelPlacement } from "./pinLabelPlacement";
export {
  isEastOfBerlin,
  isNorthOfBerlin,
  isNorthOfHamburg,
  placeLabelBesidePin,
  resolvePinLabelPlacement,
} from "./pinLabelPlacement";

type LabelStyle = ClampedVisualSettings["city_label_style"];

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
  labelStyle?: LabelStyle;
};

const PIN_PATH =
  "M0 0 L-9.5 -20.5 C-16 -30 -11 -46 0 -46 C11 -46 16 -30 9.5 -20.5 Z";

/** RAL 1003 Signalgelb — German town-entry sign yellow. */
const ORTSSCHILD_YELLOW = "#FFCC00";
const ORTSSCHILD_INK = "#000000";

export function CityPinBillboard({
  city,
  pinScale,
  unit,
  pinFilter,
  pinFill,
  pinStroke,
  showLabel,
  showCrest,
  labelStyle = "plain",
}: Props) {
  const s = (pinScale / 100) * unit;
  const crestOk =
    Boolean(showCrest && city.crestUrl) && labelStyle !== "ortsschild";
  const label = city.name;
  const placement = resolvePinLabelPlacement(city.latitude, city.longitude);
  const beside = placement === "left";
  const below = placement === "below";
  const isOrtsschild = labelStyle === "ortsschild";

  // The marker annotates the map, it does not compete with it. At the previous
  // sizes the name outweighed the whole silhouette it was pointing into.
  const crestPx = 21 * s;
  const pinW = 40 * s;
  const pinH = 52 * s;
  // Ortsschild needs a touch more size so the double border still reads at pin scale.
  const fontPx = isOrtsschild
    ? Math.max(13, 14.5 * s)
    : Math.max(12, 13 * s);

  const nameNode = showLabel ? (
    <CityNameLabel label={label} fontPx={fontPx} style={labelStyle} />
  ) : null;
  const crestNode = crestOk ? (
    <CrestImage src={city.crestUrl!} size={crestPx} />
  ) : null;

  const labelCluster =
    showLabel || crestOk ? (
      <div
        data-city-pin-label-cluster={placement}
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 7 * s,
          // Beside: sit down at the tip, not at mid-pin.
          marginBottom: beside ? pinH * 0.06 : 0,
          marginTop: below ? 2 * s : 0,
        }}
      >
        {/* Left: Name then Crest. Above/below: Crest then Name. */}
        {beside ? (
          <>
            {nameNode}
            {crestNode}
          </>
        ) : (
          <>
            {crestNode}
            {nameNode}
          </>
        )}
      </div>
    ) : null;

  const pinSvg = (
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
  );

  return (
    <div
      data-city-marker="pin"
      data-city-pin-placement={placement}
      data-city-label-style={labelStyle}
      style={{
        display: "flex",
        flexDirection: beside ? "row" : "column",
        alignItems: beside ? "flex-end" : "center",
        gap: beside ? 10 * s : isOrtsschild ? 6 * s : 4 * s,
      }}
    >
      {below ? (
        <>
          {pinSvg}
          {labelCluster}
        </>
      ) : (
        <>
          {labelCluster}
          {pinSvg}
        </>
      )}
    </div>
  );
}

function CityNameLabel({
  label,
  fontPx,
  style,
}: {
  label: string;
  fontPx: number;
  style: LabelStyle;
}) {
  if (style === "ortsschild") {
    return <OrtsschildLabel label={label} fontPx={fontPx} />;
  }
  return <PlainMapLabel label={label} fontPx={fontPx} />;
}

/** Legacy white outlined map label. */
function PlainMapLabel({ label, fontPx }: { label: string; fontPx: number }) {
  return (
    <span
      data-city-pin-label={label}
      data-city-label-variant="plain"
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

/**
 * Yellow German town-entry sign (Ortseingangsschild): Signalgelb field,
 * black double frame (thin outer + medium inner), name only — no Kreis line.
 * Plate hugs the name (real Ortsschild proportions); long names cap + fit/split.
 *
 * Nested yellow plates (not outline-offset, not box-shadow rings): the gutter
 * between the two black strokes must be opaque Signalgelb. Outline-offset left
 * that ring transparent so the map showed through.
 */
function OrtsschildLabel({ label, fontPx }: { label: string; fontPx: number }) {
  const layout = layoutOrtsschild(label, fontPx);

  return (
    <div
      className="city-ortsschild-float"
      style={{
        display: "inline-block",
        flexShrink: 0,
      }}
    >
      {/* Outer plate: thin black edge + opaque yellow gutter.
          Drop-shadow stays here (static) so the float animation only moves
          a composited transform layer — filter+transform on one node stutters. */}
      <div
        data-city-pin-label={label}
        data-city-label-variant="ortsschild"
        role="img"
        aria-label={label}
        style={{
          display: "inline-flex",
          boxSizing: "border-box",
          background: ORTSSCHILD_YELLOW,
          border: `${layout.outerBorder}px solid ${ORTSSCHILD_INK}`,
          borderRadius: layout.outerRadius,
          padding: layout.yellowGap,
          filter: "drop-shadow(0 2px 3px rgba(0, 16, 40, 0.3))",
        }}
      >
        {/* Inner plate: width follows longest line; maxWidth stops banners. */}
        <div
          style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            boxSizing: "border-box",
            width: "max-content",
            maxWidth: layout.maxPlateInnerWidth,
            background: ORTSSCHILD_YELLOW,
            border: `${layout.innerBorder}px solid ${ORTSSCHILD_INK}`,
            borderRadius: layout.innerRadius,
            padding: `${layout.padY}px ${layout.padX}px`,
          }}
        >
          {layout.lines.map((line, i) => (
            <span
              key={`${line}-${i}`}
              style={{
                color: ORTSSCHILD_INK,
                fontSize: layout.size,
                fontFamily:
                  '"DIN 1451", "DIN Alternate", "Roboto Condensed", "Arial Narrow", "Helvetica Neue Condensed", Arial, sans-serif',
                fontWeight: 700,
                fontStretch: "condensed",
                lineHeight: layout.twoLine ? 1.1 : 1.05,
                whiteSpace: "nowrap",
                letterSpacing: "0.02em",
                textTransform: "none",
                textAlign: "center",
                display: "block",
              }}
            >
              {line}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function CrestImage({ src, size }: { src: string; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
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
