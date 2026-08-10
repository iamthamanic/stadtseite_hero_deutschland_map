/**
 * Map-surface footprint for the city pin (radar rings + tip anchor).
 * The upright pin/label/crest live in CityPinBillboard outside the 3D map.
 * Location: src/features/city-hero/CityLocationMarker.tsx
 */
"use client";

type Props = {
  x: number;
  y: number;
  pinScale: number;
  radarStroke: string;
};

/** Staggered so the ripples never overlap into a busy pulse. */
const RADAR_RINGS = [
  { delay: "0s", width: 1.4 },
  { delay: "1.6s", width: 1.2 },
  { delay: "3.2s", width: 1 },
] as const;

export function CityLocationMarker({ x, y, pinScale, radarStroke }: Props) {
  const s = (pinScale / 100) * 1.0;

  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      aria-hidden="true"
      data-city-marker="footprint"
    >
      {/* Invisible tip anchor — measured in screen space so the upright pin
          can sit outside the map's 3D transform. */}
      <circle r={0.5} fill="transparent" data-city-marker-anchor="true" />
      <g className="map-pin-radar">
        {RADAR_RINGS.map(({ delay, width }) => (
          <circle
            key={delay}
            className="map-pin-radar__ring"
            r={16}
            fill="none"
            style={{
              stroke: radarStroke,
              strokeWidth: width,
              animationDelay: delay,
            }}
          />
        ))}
        {/* Static pool under the rings: the location stays legible between
            pulses instead of blinking in and out with the animation. */}
        <circle r={13} fill="rgba(120,215,255,0.16)" />
        <circle r={6.5} fill="rgba(160,230,255,0.55)" />
        <circle r={2.8} fill="#ffffff" />
      </g>
    </g>
  );
}
