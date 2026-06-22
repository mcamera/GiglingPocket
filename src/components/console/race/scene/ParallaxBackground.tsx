"use client";

import { useEffect, useRef, useState } from "react";
import { FACTION_COLORS } from "../../../../lib/racing/faction";

interface ParallaxBackgroundProps {
  factionId: number;
  cameraOffsetPx: number;
  reducedMotion: boolean;
  zoneSky?: number;
  zoneMid?: number;
}

// Sky gradients per faction (top 35%)
const SKY_TOP: Record<number, [string, string]> = {
  0: ["#1e3a5f", "#4a90c4"],
  1: ["#2d0050", "#7c3aed"],
  2: ["#0a1f5c", "#1d4ed8"],
  3: ["#003d3a", "#0f766e"],
  4: ["#4a1a00", "#b45309"],
  5: ["#003a15", "#15803d"],
  6: ["#3d0030", "#be185d"],
  7: ["#4a1500", "#c2410c"],
  8: ["#0a0040", "#4f46e5"],
};

function skyGrad(id: number) {
  const [a, b] = SKY_TOP[id] ?? SKY_TOP[0];
  return `linear-gradient(to bottom, ${a} 0%, ${b} 100%)`;
}

// Far hills colour (dark silhouettes)
const HILL_FAR: Record<number, string> = {
  0: "#1a3a1a", 1: "#3b1068", 2: "#0c2456", 3: "#003330",
  4: "#3d1200", 5: "#003010", 6: "#320028", 7: "#3d0e00", 8: "#080030",
};
// Near hills colour (faction-tinted, brighter)
const HILL_NEAR: Record<number, string> = {
  0: "#2d6a2d", 1: "#6d28d9", 2: "#1e40af", 3: "#0d6960",
  4: "#92400e", 5: "#166534", 6: "#9d174d", 7: "#9a3412", 8: "#3730a3",
};

export function ParallaxBackground({
  factionId,
  cameraOffsetPx,
  reducedMotion,
  zoneSky = 0.35,
  zoneMid  = 0.25,
}: ParallaxBackgroundProps) {
  const [displayId, setDisplayId] = useState(factionId);
  const [fadingId, setFadingId] = useState<number | null>(null);
  const [crossFade, setCrossFade] = useState(1); // 1 = fully showing displayId
  const prevRef = useRef(factionId);

  useEffect(() => {
    if (factionId === prevRef.current) return;
    setFadingId(prevRef.current);
    setCrossFade(0);
    const t = setTimeout(() => {
      setDisplayId(factionId);
      setFadingId(null);
      setCrossFade(1);
      prevRef.current = factionId;
    }, 320);
    return () => clearTimeout(t);
  }, [factionId]);

  const off = reducedMotion ? 0 : cameraOffsetPx;

  // Translate helpers
  const farTx  = `translateX(${-(off * 0.08)}px)`;
  const midTx  = `translateX(${-(off * 0.28)}px)`;
  const nearTx = `translateX(${-(off * 0.55)}px)`;

  const skyPct  = `${zoneSky * 100}%`;
  const midTop  = `${zoneSky * 100}%`;
  const midPct  = `${zoneMid * 100}%`;
  const trackY  = `${(zoneSky + zoneMid) * 100}%`;

  function layers(id: number) {
    const farHill  = HILL_FAR[id]  ?? "#1a3a1a";
    const nearHill = HILL_NEAR[id] ?? "#2d6a2d";
    const accent   = FACTION_COLORS[id] ?? "#4b5563";

    return (
      <>
        {/* ── SKY ZONE ────────────────────────────────────────────────────── */}
        <div
          className="absolute left-0 right-0 overflow-hidden"
          style={{ top: 0, height: skyPct, background: skyGrad(id), zIndex: 0 }}
        >
          {/* Far distant mountains — very slow scroll */}
          <div
            className="absolute bottom-0 left-0"
            style={{ width: "200%", height: "75%", transform: farTx }}
          >
            {/* mountains as clip-path triangles spaced across a wide strip */}
            {[0,80,160,240,320,400,480,560,640,720,800].map((x, i) => (
              <div
                key={i}
                className="absolute bottom-0"
                style={{
                  left: x,
                  width: 70 + (i % 3) * 30,
                  height: `${45 + (i % 4) * 18}%`,
                  background: farHill,
                  clipPath: "polygon(18% 100%, 50% 5%, 82% 100%)",
                }}
              />
            ))}
          </div>
        </div>

        {/* ── MID SCENERY ZONE ────────────────────────────────────────────── */}
        <div
          className="absolute left-0 right-0 overflow-hidden"
          style={{ top: midTop, height: midPct, background: nearHill, zIndex: 1 }}
        >
          {/* Brighter sky-to-hill gradient inside mid zone */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, ${nearHill}cc 0%, ${nearHill} 55%)`,
            }}
          />
          {/* Mid rolling hills — medium speed */}
          <div
            className="absolute bottom-0 left-0"
            style={{ width: "200%", height: "80%", transform: midTx }}
          >
            {[0,60,130,200,270,340,410,480,550,620,690,760,830].map((x, i) => (
              <div
                key={i}
                className="absolute bottom-0"
                style={{
                  left: x,
                  width: 55 + (i % 4) * 20,
                  height: `${30 + (i % 5) * 14}%`,
                  background: accent,
                  opacity: 0.65 + (i % 2) * 0.15,
                  borderRadius: "50% 50% 0 0",
                }}
              />
            ))}
          </div>
          {/* Trees / structures on top of hills */}
          <div
            className="absolute bottom-0 left-0"
            style={{ width: "200%", height: "90%", transform: nearTx }}
          >
            {[15,55,105,155,205,260,310,365,415,465,520,570,620,675,730].map((x, i) => (
              <div key={i} className="absolute bottom-0" style={{ left: x }}>
                {/* trunk */}
                <div style={{ width: 5 + (i%2)*3, height: 18+(i%3)*8, background: "#5c3d11", margin: "0 auto" }} />
                {/* canopy */}
                <div style={{
                  position: "absolute",
                  bottom: 18+(i%3)*8 - 4,
                  left: -(7+(i%3)*4),
                  width: 18+(i%3)*8,
                  height: 16+(i%2)*10,
                  background: accent,
                  opacity: 0.85,
                  borderRadius: "50% 50% 30% 30%",
                }} />
              </div>
            ))}
          </div>
        </div>

        {/* ── TRACK ZONE TOP EDGE — horizon line ──────────────────────────── */}
        <div
          className="absolute left-0 right-0"
          style={{ top: trackY, height: 3, background: "#5c3d11", zIndex: 2 }}
        />
      </>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {/* Fading-out old faction */}
      {fadingId !== null && (
        <div
          className="absolute inset-0"
          style={{ opacity: 1 - crossFade, transition: "opacity 0.32s ease", zIndex: 0 }}
        >
          {layers(fadingId)}
        </div>
      )}
      {/* Active faction */}
      <div
        className="absolute inset-0"
        style={{
          opacity: crossFade,
          transition: fadingId !== null ? "opacity 0.32s ease" : "none",
          zIndex: 0,
        }}
      >
        {layers(displayId)}
      </div>
    </div>
  );
}
