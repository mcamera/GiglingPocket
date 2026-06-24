"use client";

import type { Weather } from "../../../../lib/racing/scene/types";
import type { TrackSegment } from "../../../../lib/racing/types";
import { resolveSceneAsset } from "../../../../lib/racing/scene/assets";

interface ParallaxBackgroundProps {
  segments: TrackSegment[];
  weather: Weather;
  cameraOffsetPx: number;
  pxPerM: number;
  sceneW: number;
  reducedMotion: boolean;
  zoneSky?: number;
  zoneMid?: number;
}

// Parallax depth factors (fraction of the runner-space camera offset).
const SKY_FACTOR = 0.15;
// Crowd moves 1:1 with the track/runners (NO parallax): the crowd belongs to each track
// segment, so its faction must stay spatially aligned with the giglings in that segment.
const CROWD_FACTOR = 1;

// How far (fraction of scene height) the sky image extends DOWN behind the crowd, so the
// crowd's chroma-keyed (transparent) top edge composites over the real sky image.
// The deepest crowd fade (neutral) reaches ~0.40 of the crowd band ⇒ ~0.10 of scene
// height; 0.11 covers it with a small margin.
const CROWD_SKY_OVERLAP = 0.11;

// Solid backdrop tint per weather — fallback behind the crowd where the sky image
// doesn't reach (and if the sky asset is missing).
const HAZE: Record<Weather, string> = {
  clear: "#7fa8c9",
  snow:  "#9fb0bd",
  heat:  "#c47a44",
};

// Solid fallback band colour when a crowd asset is missing (e.g. neutral).
const CROWD_FALLBACK: Record<number, string> = {
  0: "#3f4754", 1: "#5c1f1f", 2: "#5c352e", 3: "#4a3349", 4: "#2f4f49",
  5: "#2f4f38", 6: "#5c4a1f", 7: "#4a4a4a", 8: "#43314a",
};

export function ParallaxBackground({
  segments,
  weather,
  cameraOffsetPx,
  pxPerM,
  sceneW,
  reducedMotion,
  zoneSky = 0.35,
  zoneMid = 0.25,
}: ParallaxBackgroundProps) {
  const off = reducedMotion ? 0 : cameraOffsetPx;

  const skyUrl = resolveSceneAsset(`sky-${weather}`);
  const haze = HAZE[weather];

  // Sky extends past its zone, down behind the crowd's transparent top.
  const skyH   = `${(zoneSky + CROWD_SKY_OVERLAP) * 100}%`;
  const midTop = `${zoneSky * 100}%`;
  const midH   = `${zoneMid * 100}%`;
  const trackY = `${(zoneSky + zoneMid) * 100}%`;

  // Crowd segment → screen X (parallax: only the camera offset is scaled, world
  // scale stays 1:1 so contiguous segments tile end-to-end with no gap/overlap).
  function crowdScreenX(m: number): number {
    return m * pxPerM - off * CROWD_FACTOR;
  }

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {/* ── Backdrop fill behind the crowd (shows through gaps / missing assets) ── */}
      <div
        className="absolute left-0 right-0"
        style={{ top: midTop, height: midH, background: haze, zIndex: 0 }}
      />

      {/* ── Sky strip — extends down behind the crowd's transparent top ── */}
      <div
        className="absolute left-0 right-0"
        style={{
          top: 0,
          height: skyH,
          backgroundImage: skyUrl ? `url(${skyUrl})` : undefined,
          backgroundColor: haze,
          backgroundRepeat: "repeat-x",
          backgroundSize: "auto 100%",
          backgroundPosition: `${-(off * SKY_FACTOR) | 0}px 0`,
          imageRendering: "pixelated",
          zIndex: 1,
        }}
      />

      {/* ── Crowd — one tile per track segment, stitched end-to-end by world position ── */}
      <div
        className="absolute left-0 right-0 overflow-hidden"
        style={{ top: midTop, height: midH, zIndex: 2 }}
      >
        {segments.map((seg, i) => {
          const xStart = crowdScreenX(seg.startM);
          const xEnd = crowdScreenX(seg.endM);
          const w = xEnd - xStart;
          // cull off-screen segments
          if (xEnd < -2 || xStart > sceneW + 2 || w <= 0) return null;
          const url = resolveSceneAsset(`crowd-${seg.factionId}`);
          return (
            <div
              key={`${seg.startM}-${i}`}
              className="absolute top-0 bottom-0"
              style={{
                left: xStart,
                width: w,
                backgroundImage: url ? `url(${url})` : undefined,
                backgroundColor: url ? undefined : (CROWD_FALLBACK[seg.factionId] ?? "#3f4754"),
                backgroundRepeat: "repeat-x",
                backgroundSize: "auto 100%",
                backgroundPosition: "left bottom",
                imageRendering: "pixelated",
              }}
            />
          );
        })}
      </div>

      {/* ── Horizon line between crowd and track zones ── */}
      <div
        className="absolute left-0 right-0"
        style={{ top: trackY, height: 2, background: "rgba(0,0,0,0.35)", zIndex: 3 }}
      />
    </div>
  );
}
