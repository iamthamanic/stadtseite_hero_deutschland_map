/**
 * SVG Germany map — holographic neon look; geometry from /data; pin moves only.
 * Sized to match reference: large right-side map (~70–80% of visual zone height).
 * Location: src/features/city-hero-map/GermanyMap.tsx
 */
"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MAP_VIEWBOX, projectLocation } from "./mapProjection";
import { mapStyles } from "./mapStyles";
import { buildMapMesh } from "./mapMesh";
import {
  loadGermanyMapGeometry,
  peekGermanyMapGeometry,
  type GermanyMapGeometry,
} from "./loadGermanyMapGeometry";
import { CityLocationMarker } from "@/features/city-hero/CityLocationMarker";
import {
  CityPinBillboard,
} from "@/features/city-hero/CityPinBillboard";
import { resolvePinLabelPlacement } from "@/features/city-hero/pinLabelPlacement";
import type { CityHeroCity } from "@/features/city-hero/heroVisualTypes";
import type { ClampedVisualSettings } from "@/lib/geo/clampVisual";

type Props = {
  city: CityHeroCity;
  visual: ClampedVisualSettings;
  isMobile?: boolean;
};

/** Viewport coordinates — pin is portaled to document.body. */
type PinScreenPos = { left: number; top: number; unit: number };

/** Height of the pin SVG in its own user units, mirrored in CityPinBillboard. */
const PIN_UNIT_HEIGHT = 52;
/** Lowest y the marker group may reach — matches the map's sm:top-[5.5rem]. */
const HEADER_SAFE_PX = 88;

export function GermanyMap({ city, visual, isMobile = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const styles = mapStyles(visual);
  const mesh = useMemo(() => buildMapMesh(7), []);
  // Prefer cache filled by module-level / preload fetch — avoids empty first frame.
  const [geometry, setGeometry] = useState<GermanyMapGeometry | null>(
    () => peekGermanyMapGeometry(),
  );
  const [loadError, setLoadError] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const [pinScreen, setPinScreen] = useState<PinScreenPos | null>(null);

  useEffect(() => {
    if (peekGermanyMapGeometry()) {
      setGeometry(peekGermanyMapGeometry());
      return;
    }
    let cancelled = false;
    void loadGermanyMapGeometry()
      .then((geo) => {
        if (!cancelled) setGeometry(geo);
      })
      .catch((err) => {
        console.error("[GermanyMap] geometry load failed", err);
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const marker = useMemo(() => {
    if (!geometry?.projection) return null;
    try {
      return projectLocation(
        city.longitude,
        city.latitude,
        geometry.projection,
      );
    } catch {
      return null;
    }
  }, [city.latitude, city.longitude, geometry]);

  const mapScale = isMobile
    ? (visual.mobile_map_scale ?? visual.map_scale)
    : visual.map_scale;
  const mapX = isMobile
    ? (visual.mobile_map_position_x ?? visual.map_position_x)
    : visual.map_position_x;
  const mapY = isMobile
    ? (visual.mobile_map_position_y ?? visual.map_position_y)
    : visual.map_position_y;
  const mapRot = isMobile
    ? (visual.mobile_map_rotation ?? visual.map_rotation)
    : visual.map_rotation;
  const mapOpacity =
    (isMobile
      ? (visual.mobile_map_opacity ?? visual.map_opacity)
      : visual.map_opacity) / 100;

  // Positive tiltX leans the top edge away from the viewer (reference look).
  const tiltX = visual.map_tilt_x;
  const tiltY = visual.map_tilt_y;
  const perspectivePx = 1600;

  // rotateX shortens the map by cos(tilt). Pre-stretching along the map's own
  // north-south axis buys most of that length back, so a steeper tilt no longer
  // costs silhouette height. Only partial (not 1/cos) — full compensation kills
  // the foreshortening cue and the tilt stops reading as depth.
  const TILT_LENGTH_RECOVERY = 0.72;
  const tiltRad = (Math.abs(tiltX) * Math.PI) / 180;
  const stretchY =
    1 + (1 / Math.cos(tiltRad) - 1) * TILT_LENGTH_RECOVERY;

  // Just enough side wall to give the outline a physical edge — a thick slab
  // reads as a prop lying on a table, not as a map. The SVG offset is
  // foreshortened by cos(tilt) and pre-stretched by stretchY, so a sheet of
  // thickness SHEET needs SHEET * tan(tilt) / stretchY units on screen.
  const SHEET_THICKNESS = 8;
  // A flat map has no visible side wall. Below ~6deg the stacked copies would
  // only smear a dark seam along the southern coastline.
  const extrudeDepth =
    Math.abs(tiltX) < 6
      ? 0
      : Math.max(
          2,
          Math.round(1 + (SHEET_THICKNESS * Math.tan(tiltRad)) / stretchY),
        );

  // rotateX's near edge grows faster than its far edge shrinks, so the
  // perspective-projected silhouette nets a downward shift even though the
  // layout box is centered. Scales with tilt severity so a flat map (0deg)
  // is untouched and a steep one (60deg) climbs back toward the header.
  const liftPx = -(Math.abs(tiltX) / 60) * 35;

  // map_scale already sits near its 40–200 clamp ceiling, and the height
  // formula below saturates at 100% of the layout box — there is no headroom
  // left in either. This is a flat screen-space enlargement applied after
  // projection, so it grows the silhouette without fighting that ceiling or
  // touching the tilt math.
  const SIZE_BOOST = 1.14;

  const bloomId = `map-bloom-${uid}`;
  const coreBloomId = `map-core-bloom-${uid}`;
  const stateGlowId = `map-state-glow-${uid}`;
  const clipId = `map-clip-${uid}`;
  const fillId = `fill-${uid}`;
  const meshMaskId = `mesh-mask-${uid}`;

  // Reference proportions: map fills most of the right column height.
  const nudgeX = (mapX - 82) * 0.12;
  const nudgeY = (mapY - 48) * 0.22;

  // Pin/label sit outside the 3D transform (screen-aligned). Track the
  // footprint tip's screen position so the upright overlay stays planted.
  useEffect(() => {
    if (!marker) {
      setPinScreen(null);
      return;
    }

    const sync = () => {
      const shell = shellRef.current;
      const mapSvg = shell?.querySelector("svg");
      const anchor = shell?.querySelector(
        "[data-city-marker-anchor]",
      ) as SVGGraphicsElement | null;
      if (!shell || !anchor || !mapSvg) return;
      const tip = anchor.getBoundingClientRect();
      const unitFromMap = mapSvg.clientWidth / MAP_VIEWBOX.width;
      setPinScreen({
        left: tip.left + tip.width / 2,
        top: tip.top + tip.height / 2,
        unit: Math.max(0.4, unitFromMap),
      });
    };

    const frames = [
      requestAnimationFrame(() => requestAnimationFrame(sync)),
    ];
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, true);
    const ro = new ResizeObserver(sync);
    if (shellRef.current) ro.observe(shellRef.current);
    return () => {
      frames.forEach((id) => cancelAnimationFrame(id));
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync, true);
      ro.disconnect();
    };
  }, [
    marker,
    visual.pin_scale,
    tiltX,
    tiltY,
    mapRot,
    stretchY,
    nudgeX,
    nudgeY,
    mapScale,
    geometry,
  ]);

  if (loadError) {
    return (
      <div className="text-sm text-error" role="status">
        Karte konnte nicht geladen werden.
      </div>
    );
  }

  if (!geometry?.paths.length) {
    // Keep the same footprint as the real map so the hero doesn't jump.
    // Soft pulse = intentional loading, not a broken empty corner.
    return (
      <div
        className="pointer-events-none absolute bottom-auto right-2 top-[4.5rem] flex h-[38vh] items-center justify-end overflow-visible sm:bottom-[8rem] sm:top-[5.5rem] sm:h-auto lg:right-8"
        aria-hidden="true"
        data-germany-map="loading"
        style={{ opacity: mapOpacity }}
      >
        <div
          className="relative w-auto animate-pulse overflow-visible rounded-[28%] bg-[rgb(var(--hero-blue-bright-rgb)/0.18)]"
          style={{
            height: `${Math.min(100, 62 + (mapScale / 100) * 20)}%`,
            maxHeight: isMobile ? "min(250px, 32vh)" : "min(1100px, 110vh)",
            aspectRatio: `${MAP_VIEWBOX.width} / ${MAP_VIEWBOX.height}`,
            maxWidth: isMobile ? "min(165px, 44vw)" : "min(960px, 70vw)",
          }}
        />
      </div>
    );
  }

  const { paths, unitedPath } = geometry;

  return (
    <div
      ref={shellRef}
      // Top inset clears the site header (78px): the hero sits *behind* it, so
      // a smaller inset slices the North Sea coast off the silhouette.
      className="pointer-events-none absolute bottom-auto right-2 top-[4.5rem] flex h-[38vh] items-center justify-end overflow-visible sm:bottom-[8rem] sm:top-[5.5rem] sm:h-auto lg:right-8"
      style={{ opacity: mapOpacity }}
      aria-hidden="true"
      data-germany-map="active"
    >
      <div
        className="relative w-auto overflow-visible"
        style={{
          animation: "city-hero-map-fade-in 280ms ease-out",
          // Tilt must not touch the layout box. aspectRatio derives the width
          // from this height, so dividing it by stretchY (the old behaviour)
          // shrank the map horizontally too — and scaleY only ever gives the
          // vertical half back. The pre-stretch stays a pure transform; since
          // stretchY * cos(tilt) <= 1 for any tilt, it cannot overflow either.
          height: `${Math.min(100, 62 + (mapScale / 100) * 20)}%`,
          // Mobile stacks headline and form over the visual, so the map has to
          // stay an accent in the upper right instead of filling the screen.
          // Mobile caps allow for the perspective spread: a steep tilt widens
          // the near edge well past the layout box, and the headline sits
          // directly left of it.
          maxHeight: isMobile ? "min(250px, 32vh)" : "min(1100px, 110vh)",
          aspectRatio: `${MAP_VIEWBOX.width} / ${MAP_VIEWBOX.height}`,
          maxWidth: isMobile ? "min(165px, 44vw)" : "min(960px, 70vw)",
          paddingTop: 0,
          boxSizing: "content-box",
          // The leading translateY sits outside perspective()/rotateX(), so it
          // shifts the already-projected silhouette in flat screen pixels. A
          // tilt grows the near (bottom) edge far more than it shrinks the far
          // edge — center-anchored rotation still nets a downward visual
          // shift, which read as empty space above the map. This pulls the
          // whole projected result back up without touching the tilt math.
          transform: `translateY(${liftPx}px) scale(${SIZE_BOOST}) perspective(${perspectivePx}px) translate(${nudgeX}%, ${nudgeY}%) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotate(${mapRot}deg) scaleY(${stretchY})`,
          transformOrigin: "center center",
        }}
      >
        <svg
          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label=""
          overflow="visible"
          className="block h-full w-full"
          style={{ filter: styles.dropShadow }}
        >
          <defs>
            {/* Blur only — no feMerge with the source. Merging is what turned
                the old glow into an all-over softening of the whole map. */}
            <filter id={bloomId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation={styles.bloomBlur} />
            </filter>
            <filter id={coreBloomId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={styles.coreBloomBlur} />
            </filter>
            <filter
              id={stateGlowId}
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
            >
              <feGaussianBlur stdDeviation={styles.stateGlowBlur} />
            </filter>
            <linearGradient id={fillId} x1="0" y1="0" x2="1" y2="1">
              {styles.fillStops.map((stop) => (
                <stop
                  key={stop.offset}
                  offset={stop.offset}
                  style={{ stopColor: stop.color }}
                />
              ))}
            </linearGradient>
            <clipPath id={clipId}>
              <path d={unitedPath} />
            </clipPath>
            {/* Mesh is dense near the coastline and thins out toward the middle. */}
            <radialGradient id={meshMaskId} cx="0.5" cy="0.5" r="0.62">
              <stop offset="0%" stopColor="#b0b0b0" />
              <stop offset="55%" stopColor="#dcdcdc" />
              <stop offset="100%" stopColor="#ffffff" />
            </radialGradient>
            <mask id={`${meshMaskId}-mask`}>
              <rect
                x="0"
                y="0"
                width={MAP_VIEWBOX.width}
                height={MAP_VIEWBOX.height}
                fill={`url(#${meshMaskId})`}
              />
            </mask>
          </defs>

          <g className="map-art-direction-transform">
            {/* Bloom pass sits behind everything and is the only filtered node. */}
            <path
              d={unitedPath}
              fill="none"
              filter={`url(#${bloomId})`}
              style={{
                stroke: styles.bloomStroke,
                strokeWidth: styles.bloomWidth,
              }}
            />

            {extrudeDepth > 0 ? (
              /* Extruded side wall: stacked copies of the outline read as a
                 solid slab, which sells depth better than a tilted plane. */
              <g data-map-extrusion="true">
                {Array.from({ length: extrudeDepth }, (_, i) => (
                  <path
                    key={`extrude-${i}`}
                    d={unitedPath}
                    transform={`translate(0 ${extrudeDepth - i})`}
                    style={{
                      fill: styles.extrudeFill,
                      stroke: styles.extrudeEdge,
                      strokeWidth: 0.6,
                    }}
                  />
                ))}
              </g>
            ) : null}

            {paths.map((d, i) => (
              <path
                key={`fill-${i}`}
                d={d}
                fill={`url(#${fillId})`}
                stroke="none"
              />
            ))}

            <g clipPath={`url(#${clipId})`} mask={`url(#${meshMaskId}-mask)`}>
              {mesh.lines.map((d, i) => (
                <path
                  key={`mesh-${i}`}
                  d={d}
                  fill="none"
                  strokeWidth={0.36}
                  style={{ stroke: styles.meshStroke }}
                />
              ))}
              {mesh.nodes.map((node, i) => (
                <circle
                  key={`dot-${i}`}
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  style={{
                    fill: node.bright ? styles.meshDotBright : styles.meshDot,
                  }}
                />
              ))}
            </g>

            {/* State borders are light tubes, not hairlines: a blurred pass
                carries the halo, a thin crisp pass carries the core. */}
            <g filter={`url(#${stateGlowId})`}>
              {paths.map((d, i) => (
                <path
                  key={`state-glow-${i}`}
                  d={d}
                  fill="none"
                  style={{
                    stroke: styles.stateGlowStroke,
                    strokeWidth: styles.stateGlowWidth,
                  }}
                />
              ))}
            </g>

            {paths.map((d, i) => (
              <path
                key={`stroke-${i}`}
                d={d}
                fill="none"
                style={{
                  stroke: styles.stroke,
                  strokeWidth: styles.strokeWidth,
                }}
              />
            ))}

            {/* Tight halo hugging the coastline, then the crisp rim on top. */}
            <path
              d={unitedPath}
              fill="none"
              filter={`url(#${coreBloomId})`}
              style={{
                stroke: styles.coreBloomStroke,
                strokeWidth: styles.coreBloomWidth,
              }}
            />
            <path
              d={unitedPath}
              fill="none"
              style={{
                stroke: styles.rimStroke,
                strokeWidth: styles.rimWidth,
              }}
            />

            {marker ? (
              <CityLocationMarker
                x={marker[0]}
                y={marker[1]}
                pinScale={visual.pin_scale}
                radarStroke={styles.radarStroke}
              />
            ) : null}
          </g>
        </svg>

      </div>

      {/* Portaled to body: zero chance of inheriting the map's 3D transform. */}
      {marker && pinScreen && typeof document !== "undefined"
        ? createPortal(
            (() => {
              const placement = resolvePinLabelPlacement(
                city.latitude,
                city.longitude,
              );
              // Pin tip is bottom-center of the pin SVG (40 user units wide).
              const pinHalfPx =
                ((visual.pin_scale / 100) * pinScreen.unit * 40) / 2;
              // The group is drawn upward from the tip, so a coastal city like
              // Flensburg pushes it into the site header. Hold it below the
              // header line; a few pixels off the exact point beat a marker
              // painted over the navigation.
              const pinHeightPx =
                (visual.pin_scale / 100) * pinScreen.unit * PIN_UNIT_HEIGHT;
              const topPx = Math.max(
                pinScreen.top,
                HEADER_SAFE_PX + pinHeightPx,
              );
              // Anchor the pin tip on the geo point:
              // - left/above: tip is the bottom of the billboard stack
              // - below: tip is the bottom of the pin only (label hangs under)
              const transform =
                placement === "left"
                  ? `translate(calc(-100% + ${pinHalfPx}px), -100%)`
                  : placement === "below"
                    ? `translate(-50%, -${pinHeightPx}px)`
                    : "translate(-50%, -100%)";
              return (
                <div
                  data-city-marker-billboard-host="true"
                  data-city-pin-placement={placement}
                  style={{
                    position: "fixed",
                    left: pinScreen.left,
                    top: topPx,
                    transform,
                    pointerEvents: "none",
                    zIndex: 40,
                  }}
                >
                  <CityPinBillboard
                    city={city}
                    pinScale={visual.pin_scale}
                    unit={pinScreen.unit}
                    pinFilter={styles.pinFilter}
                    pinFill={styles.pinFill}
                    pinStroke={styles.pinStroke}
                    showLabel={visual.show_city_label}
                    showCrest={visual.show_city_crest}
                    labelStyle={visual.city_label_style}
                  />
                </div>
              );
            })(),
            document.body,
          )
        : null}
    </div>
  );
}
