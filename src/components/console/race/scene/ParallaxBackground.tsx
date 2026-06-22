"use client";

import { useEffect, useRef, useState } from "react";
import { FACTION_COLORS, FACTION_NAMES } from "../../../../lib/racing/faction";

interface ParallaxBackgroundProps {
  factionId: number;
  cameraOffsetPx: number;
  reducedMotion: boolean;
}

const LAYER_FACTORS = { far: 0.1, mid: 0.3, near: 0.6 };

// Faction-based color palettes for the placeholder backgrounds
function factionBgColors(id: number): { far: string; mid: string; near: string } {
  const base = FACTION_COLORS[id] ?? "#4b5563";
  return {
    far: `${base}22`,
    mid: `${base}44`,
    near: `${base}33`,
  };
}

interface LayerProps {
  layer: "far" | "mid" | "near";
  factionId: number;
  offsetPx: number;
  reducedMotion: boolean;
}

function ParallaxLayer({ layer, factionId, offsetPx, reducedMotion }: LayerProps) {
  const colors = factionBgColors(factionId);
  const color = colors[layer];
  const translateX = reducedMotion ? 0 : -offsetPx * LAYER_FACTORS[layer];

  const zIndex = layer === "far" ? 0 : layer === "mid" ? 1 : 2;

  // Simple geometric placeholder for each layer
  const content =
    layer === "far" ? (
      // Far: sky gradient with silhouette shapes
      <div className="absolute inset-0 flex items-end gap-2 px-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex-shrink-0"
            style={{
              width: 20 + i * 8,
              height: 30 + i * 12,
              backgroundColor: color,
              opacity: 0.6 + i * 0.05,
              borderRadius: "4px 4px 0 0",
              alignSelf: "flex-end",
            }}
          />
        ))}
      </div>
    ) : layer === "mid" ? (
      // Mid: obstacles / terrain
      <div className="absolute inset-0 flex items-end gap-4 px-2 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex-shrink-0"
            style={{
              width: 12 + (i % 3) * 6,
              height: 16 + (i % 4) * 8,
              backgroundColor: color,
              opacity: 0.8,
              borderRadius: "3px 3px 0 0",
              alignSelf: "flex-end",
            }}
          />
        ))}
      </div>
    ) : (
      // Near: ground details
      <div className="absolute inset-0 flex items-end overflow-hidden">
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="flex-shrink-0"
            style={{
              width: 8 + (i % 2) * 4,
              height: 6 + (i % 3) * 4,
              backgroundColor: color,
              opacity: 0.9,
              alignSelf: "flex-end",
              marginRight: 6,
            }}
          />
        ))}
      </div>
    );

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ zIndex, transform: `translateX(${translateX}px)`, transition: reducedMotion ? "none" : undefined }}
    >
      {content}
    </div>
  );
}

export function ParallaxBackground({ factionId, cameraOffsetPx, reducedMotion }: ParallaxBackgroundProps) {
  const [displayId, setDisplayId] = useState(factionId);
  const [fadingId, setFadingId] = useState<number | null>(null);
  const [opacity, setOpacity] = useState(1);
  const prevId = useRef(factionId);

  // Cross-fade on faction change
  useEffect(() => {
    if (factionId === prevId.current) return;
    setFadingId(prevId.current);
    setOpacity(0);
    const t = setTimeout(() => {
      setDisplayId(factionId);
      setFadingId(null);
      setOpacity(1);
      prevId.current = factionId;
    }, 300);
    return () => clearTimeout(t);
  }, [factionId]);

  const factionLabel = FACTION_NAMES[displayId] ?? "Neutral";

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Sky background */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, ${FACTION_COLORS[displayId] ?? "#1a1a2e"}33 0%, var(--color-screen) 100%)`,
          transition: "background 0.3s ease",
          opacity,
        }}
      />

      {/* Fading out layer */}
      {fadingId !== null && (
        <div className="absolute inset-0" style={{ opacity: 1 - opacity, transition: "opacity 0.3s ease" }}>
          {(["far", "mid", "near"] as const).map((l) => (
            <ParallaxLayer key={l} layer={l} factionId={fadingId} offsetPx={cameraOffsetPx} reducedMotion={reducedMotion} />
          ))}
        </div>
      )}

      {/* Active faction layers */}
      <div className="absolute inset-0" style={{ opacity, transition: "opacity 0.3s ease" }}>
        {(["far", "mid", "near"] as const).map((l) => (
          <ParallaxLayer key={l} layer={l} factionId={displayId} offsetPx={cameraOffsetPx} reducedMotion={reducedMotion} />
        ))}
      </div>

      {/* Faction label in corner */}
      <div
        className="absolute top-1 right-1 font-pixel"
        style={{ fontSize: 5, color: FACTION_COLORS[displayId] ?? "var(--color-ink-muted)", opacity: 0.6 }}
      >
        {factionLabel.toUpperCase()}
      </div>
    </div>
  );
}
