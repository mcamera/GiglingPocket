"use client";

import { useEffect, useRef, useState } from "react";
import { FACTION_COLORS, FACTION_NAMES } from "../../../../lib/racing/faction";

interface ParallaxBackgroundProps {
  factionId: number;
  cameraOffsetPx: number;
  reducedMotion: boolean;
  /** Fraction (0–1) of total scene height occupied by the sky zone. Default 0.35 */
  zoneSky?: number;
  /** Fraction (0–1) of total scene height occupied by the mid scenery zone. Default 0.25 */
  zoneMid?: number;
}

// Per-layer parallax speeds (fraction of cameraOffset applied)
const FAR_FACTOR  = 0.08;
const MID_FACTOR  = 0.28;
const NEAR_FACTOR = 0.55;

// Faction colour palette helpers
function skyGradient(id: number): string {
  const base = FACTION_COLORS[id] ?? "#1a1a2e";
  return `linear-gradient(to bottom, ${base}55 0%, ${base}18 60%, var(--color-screen) 100%)`;
}
function midColor(id: number): string { return `${FACTION_COLORS[id] ?? "#4b5563"}60`; }
function nearColor(id: number): string { return `${FACTION_COLORS[id] ?? "#374151"}80`; }

// ── Sky zone — gradient + distant silhouette shapes ──────────────────────────
function SkyLayer({ factionId, offsetPx }: { factionId: number; offsetPx: number }) {
  const color = FACTION_COLORS[factionId] ?? "#4b5563";
  // Mountains / distant peaks — 7 shapes at varying heights
  const peaks = [
    { x: 0,   w: 90,  h: "55%", op: 0.30 },
    { x: 70,  w: 120, h: "70%", op: 0.22 },
    { x: 160, w: 80,  h: "45%", op: 0.28 },
    { x: 220, w: 140, h: "75%", op: 0.18 },
    { x: 340, w: 100, h: "60%", op: 0.25 },
    { x: 420, w: 110, h: "50%", op: 0.20 },
    { x: 500, w: 90,  h: "65%", op: 0.15 },
  ];
  const tx = -offsetPx * FAR_FACTOR;
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: skyGradient(factionId) }}>
      <div className="absolute inset-0" style={{ transform: `translateX(${tx}px)` }}>
        {peaks.map((p, i) => (
          <div
            key={i}
            className="absolute bottom-0"
            style={{
              left: p.x,
              width: p.w,
              height: p.h,
              background: `linear-gradient(to top, ${color}${Math.round(p.op * 255).toString(16).padStart(2,"0")} 0%, transparent 100%)`,
              clipPath: "polygon(15% 100%, 50% 0%, 85% 100%)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Mid zone — terrain/scenery elements ─────────────────────────────────────
function MidLayer({ factionId, offsetPx }: { factionId: number; offsetPx: number }) {
  const color = FACTION_COLORS[factionId] ?? "#4b5563";
  const tx = -offsetPx * MID_FACTOR;
  // Trees / columns — alternating heights for variety
  const elems = [
    { x: 10,  w: 14, h: "88%", rx: 3 },
    { x: 35,  w: 20, h: "65%", rx: 3 },
    { x: 65,  w: 12, h: "80%", rx: 3 },
    { x: 90,  w: 22, h: "50%", rx: 4 },
    { x: 125, w: 14, h: "90%", rx: 3 },
    { x: 150, w: 18, h: "60%", rx: 3 },
    { x: 180, w: 12, h: "75%", rx: 3 },
    { x: 210, w: 24, h: "55%", rx: 5 },
    { x: 245, w: 14, h: "85%", rx: 3 },
    { x: 270, w: 20, h: "65%", rx: 3 },
    { x: 300, w: 12, h: "70%", rx: 3 },
    { x: 325, w: 18, h: "80%", rx: 3 },
    { x: 355, w: 24, h: "50%", rx: 4 },
    { x: 388, w: 14, h: "88%", rx: 3 },
    { x: 415, w: 20, h: "62%", rx: 3 },
    { x: 445, w: 12, h: "72%", rx: 3 },
    { x: 470, w: 22, h: "55%", rx: 4 },
  ];
  return (
    <div
      className="absolute inset-0 overflow-hidden flex items-end"
      style={{ background: `linear-gradient(to top, ${midColor(factionId)} 0%, transparent 80%)` }}
    >
      <div className="relative w-full h-full" style={{ transform: `translateX(${tx}px)` }}>
        {elems.map((e, i) => (
          <div
            key={i}
            className="absolute bottom-0"
            style={{
              left: e.x,
              width: e.w,
              height: e.h,
              background: color,
              opacity: 0.55 + (i % 3) * 0.08,
              borderRadius: `${e.rx}px ${e.rx}px 0 0`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Near zone — foreground bushes / fence at the track edge ──────────────────
function NearLayer({ factionId, offsetPx }: { factionId: number; offsetPx: number }) {
  const color = FACTION_COLORS[factionId] ?? "#374151";
  const tx = -offsetPx * NEAR_FACTOR;
  const bushes = [4,52,105,160,215,270,325,380,435];
  return (
    <div className="absolute inset-0 overflow-hidden flex items-end">
      <div className="relative w-full" style={{ height: "40%", transform: `translateX(${tx}px)` }}>
        {bushes.map((x, i) => (
          <div
            key={i}
            className="absolute bottom-0 rounded-t-full"
            style={{
              left: x,
              width: 30 + (i % 3) * 10,
              height: 16 + (i % 2) * 8,
              background: color,
              opacity: 0.7,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function ParallaxBackground({
  factionId,
  cameraOffsetPx,
  reducedMotion,
  zoneSky = 0.35,
  zoneMid = 0.25,
}: ParallaxBackgroundProps) {
  // Cross-fade on faction change
  const [displayId, setDisplayId] = useState(factionId);
  const [fadingId, setFadingId] = useState<number | null>(null);
  const [opacity, setOpacity] = useState(1);
  const prevIdRef = useRef(factionId);

  useEffect(() => {
    if (factionId === prevIdRef.current) return;
    setFadingId(prevIdRef.current);
    setOpacity(0);
    const t = setTimeout(() => {
      setDisplayId(factionId);
      setFadingId(null);
      setOpacity(1);
      prevIdRef.current = factionId;
    }, 280);
    return () => clearTimeout(t);
  }, [factionId]);

  const offset = reducedMotion ? 0 : cameraOffsetPx;
  const skyH   = `${zoneSky  * 100}%`;
  const midH   = `${zoneMid  * 100}%`;
  const midTop = `${zoneSky  * 100}%`;

  function renderLayers(id: number) {
    return (
      <>
        {/* Sky zone */}
        <div className="absolute left-0 right-0" style={{ top: 0, height: skyH }}>
          <SkyLayer factionId={id} offsetPx={offset} />
        </div>
        {/* Mid scenery zone */}
        <div className="absolute left-0 right-0" style={{ top: midTop, height: midH }}>
          <MidLayer factionId={id} offsetPx={offset} />
        </div>
        {/* Near — top strip of the track band */}
        <div
          className="absolute left-0 right-0"
          style={{ top: `${(zoneSky + zoneMid) * 100}%`, height: "8%" }}
        >
          <NearLayer factionId={id} offsetPx={offset} />
        </div>
      </>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Fading-out previous faction */}
      {fadingId !== null && (
        <div
          className="absolute inset-0"
          style={{ opacity: 1 - opacity, transition: "opacity 0.28s ease" }}
        >
          {renderLayers(fadingId)}
        </div>
      )}
      {/* Active faction */}
      <div
        className="absolute inset-0"
        style={{ opacity, transition: fadingId !== null ? "opacity 0.28s ease" : "none" }}
      >
        {renderLayers(displayId)}
      </div>

      {/* Faction label */}
      <div
        className="absolute top-1 right-1 font-pixel"
        style={{
          fontSize: 5,
          color: FACTION_COLORS[displayId] ?? "var(--color-ink-muted)",
          opacity: 0.5,
          zIndex: 2,
        }}
      >
        {(FACTION_NAMES[displayId] ?? "Neutral").toUpperCase()}
      </div>
    </div>
  );
}
