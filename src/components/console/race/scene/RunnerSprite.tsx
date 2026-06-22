"use client";

import type { SceneRunner } from "../../../../lib/racing/scene/types";

interface RunnerSpriteProps {
  runner: SceneRunner;
  xPx: number;
  yPx: number;
  scale: number;
  reducedMotion: boolean;
}

// Base sprite dimensions at scale=1
const BODY_W = 14;
const BODY_H = 18;
const LEG_W  = 5;
const LEG_H  = 10;
const EYE_SIZE = 4;

export function RunnerSprite({ runner, xPx, yPx, scale, reducedMotion }: RunnerSpriteProps) {
  const { color, isLeader, isYou, isSelected, boosted, rank, finished } = runner;

  const bw = Math.round(BODY_W * scale);
  const bh = Math.round(BODY_H * scale);
  const lw = Math.max(2, Math.round(LEG_W  * scale));
  const lh = Math.max(3, Math.round(LEG_H  * scale));
  const es = Math.max(2, Math.round(EYE_SIZE * scale));
  const totalH = bh + lh;

  const isAnimate = !reducedMotion && !finished;
  const showRank  = rank > 0;

  // Leader gets a gold crown colour; YOU gets white border
  const borderColor = isLeader ? "#fbbf24" : isYou ? "#ffffff" : "#000000";
  const borderW     = isLeader || isYou ? 2 : 1;

  return (
    <div
      className="absolute pointer-events-none select-none"
      style={{
        left: xPx,
        top: yPx - totalH / 2,
        transform: "translateX(-50%)",
        zIndex: isLeader ? 12 : isYou ? 11 : 8,
      }}
    >
      {/* Boost aura behind sprite */}
      {boosted && !reducedMotion && (
        <div
          className="absolute"
          style={{
            inset: -4,
            borderRadius: "40%",
            background: `radial-gradient(ellipse at center, ${color}88 0%, transparent 70%)`,
            animation: "gigling-pulse 0.5s steps(2) infinite",
          }}
        />
      )}

      {/* Rank label — above the sprite */}
      {showRank && (
        <div
          className="absolute w-full text-center font-pixel"
          style={{
            bottom: "100%",
            fontSize: Math.max(5, Math.round(5 * scale)),
            color: isLeader ? "#fbbf24" : "rgba(255,255,255,0.7)",
            lineHeight: 1,
            marginBottom: 1,
            textShadow: "0 1px 2px #000",
            whiteSpace: "nowrap",
          }}
        >
          {isLeader ? "👑" : `${rank}`}
        </div>
      )}

      {/* Selection indicator ring */}
      {isSelected && !isYou && (
        <div
          className="absolute"
          style={{
            inset: -3,
            border: "1.5px dashed #fbbf24",
            borderRadius: "30%",
            opacity: 0.9,
          }}
        />
      )}

      {/* Speed lines (boost) */}
      {boosted && (
        <div
          className="absolute"
          style={{
            right: "100%",
            top: Math.round(bh * 0.3),
            width: Math.round(12 * scale),
            height: Math.round(lh * 0.8),
            background:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.8) 0 1px, transparent 1px 4px)",
            marginRight: 2,
          }}
        />
      )}

      {/* Body */}
      <div
        style={{
          position: "relative",
          width: bw,
          height: bh,
          background: color,
          border: `${borderW}px solid ${borderColor}`,
          borderRadius: `${Math.round(bw * 0.35)}px ${Math.round(bw * 0.5)}px ${Math.round(bw * 0.2)}px ${Math.round(bw * 0.2)}px`,
          boxShadow: isLeader
            ? `0 0 6px 2px #fbbf2488`
            : isYou
            ? `0 0 6px 2px #ffffff88`
            : undefined,
          imageRendering: "pixelated",
          // Bob animation
          animation: isAnimate ? `gigling-bob 0.3s steps(2) infinite` : undefined,
        }}
      >
        {/* Eye */}
        <div
          style={{
            position: "absolute",
            top: Math.round(bh * 0.22),
            right: Math.round(bw * 0.18),
            width: es,
            height: es,
            background: "#ffffff",
            border: "1px solid #000",
            borderRadius: "50%",
          }}
        />
        {/* YOU label on body */}
        {isYou && (
          <div
            className="font-pixel"
            style={{
              position: "absolute",
              bottom: 1,
              left: 0,
              right: 0,
              textAlign: "center",
              fontSize: Math.max(4, Math.round(4.5 * scale)),
              color: "#fff",
              lineHeight: 1,
              textShadow: "0 1px 1px #000",
            }}
          >
            YOU
          </div>
        )}
      </div>

      {/* Legs */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-evenly",
          paddingTop: 1,
        }}
      >
        {[0, 1].map((legIdx) => (
          <div
            key={legIdx}
            style={{
              width: lw,
              height: lh,
              background: color,
              border: `1px solid #000`,
              transformOrigin: "top center",
              animation: isAnimate
                ? `gigling-leg-${legIdx === 0 ? "a" : "b"} 0.3s steps(2) infinite`
                : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}
