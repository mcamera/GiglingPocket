"use client";

import type { SceneRunner } from "../../../../lib/racing/scene/types";
import { resolveSceneAsset } from "../../../../lib/racing/scene/assets";

interface RunnerSpriteProps {
  runner: SceneRunner;
  xPx: number;
  yPx: number;
  /** Fixed on-screen square cell size in px (same for every runner). */
  cellPx: number;
  /** Freeze the gait on frame 0 (pre-race). */
  paused?: boolean;
}

// Sprite-sheet geometry: 8 columns (gallop frames) × 2 rows (0 = run, 1 = boost).
const COLS = 8;
const ROWS = 2;

export function RunnerSprite({ runner, xPx, yPx, cellPx, paused = false }: RunnerSpriteProps) {
  const { factionId, color, isYou, boosted, laneIndex } = runner;

  const cell = Math.round(cellPx);
  const sheetUrl = resolveSceneAsset(`gigling-${factionId}`) ?? resolveSceneAsset("gigling-0");

  // Gait is gated by the race PHASE (via `paused`), not the per-runner `finished` flag —
  // that flag is unreliable across data sources (live API vs recorded replay).
  const animate = !paused;
  const showBoost = boosted && animate;

  const stripW = cell * COLS;
  const sheetH = cell * ROWS;
  // Gait duration is CONSTANT — never tied to `boosted`. Changing animation-duration on a
  // running animation re-bases its progress and makes the step() frame jump ("corte between
  // images"), which happened whenever speedMultiplier flickered around 1. Boost is shown via
  // the glow / speed-lines / scale instead, so the run-cycle style stays perfectly stable.
  const GAIT_DURATION = "0.5s";

  return (
    <div
      className="absolute pointer-events-none select-none"
      style={{
        left: xPx,
        top: yPx - cell / 2,
        width: cell,
        height: cell,
        // Grow from the feet when boosting so it stays on its lane.
        transformOrigin: "center bottom",
        transform: showBoost ? "translateX(-50%) scale(1.15)" : "translateX(-50%)",
        // Overlap order is strictly front-to-back by lane (bottom lane closest), always —
        // the gigling keeps the position/order the server sends, even while boosting.
        zIndex: 8 + laneIndex,
      }}
    >
      {/* YOU ring — gold silhouette border */}
      {isYou && (
        <div
          className="absolute"
          style={{
            inset: -3,
            borderRadius: "30%",
            outline: "2.5px solid #FFD700",
            boxShadow: "0 0 8px 3px #FFD70055",
          }}
        />
      )}

      {/* Boost — white speed lines trailing behind (the gigling runs to the right) */}
      {showBoost && (
        <div
          className="absolute"
          style={{
            right: "60%",
            top: "32%",
            width: cell * 0.95,
            height: cell * 0.34,
            background: `repeating-linear-gradient(to bottom, rgba(255,255,255,0.95) 0 2px, transparent 2px ${Math.max(4, Math.round(cell * 0.1))}px)`,
            WebkitMaskImage: "linear-gradient(to right, transparent, #000)",
            maskImage: "linear-gradient(to right, transparent, #000)",
            animation: "gigling-speedlines 0.14s steps(2) infinite",
          }}
        />
      )}

      {/* Clip window (STATIC) — clips the filmstrip to one cell and carries the boost glow.
          Keeping the drop-shadow off the animated child avoids compositor tearing. */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          filter: showBoost
            ? `drop-shadow(0 0 3px #FFD700) drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 5px ${color})`
            : isYou
              ? `drop-shadow(0 0 3px #FFD700)`
              : undefined,
        }}
      >
        {/* Filmstrip — 8 cells wide; translateX(-100%) with steps(8) walks frames 0..7. */}
        <div
          style={{
            width: stripW,
            height: cell,
            backgroundImage: sheetUrl ? `url(${sheetUrl})` : undefined,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${stripW}px ${sheetH}px`,
            backgroundPosition: "0px 0px",
            imageRendering: "pixelated",
            willChange: "transform",
            animationName: animate ? "gigling-run" : "none",
            animationDuration: GAIT_DURATION,
            animationTimingFunction: `steps(${COLS})`,
            animationIterationCount: "infinite",
          }}
        />
      </div>

      {/* YOU tag — pixel font, gold, matches title style */}
      {isYou && (
        <div
          className="absolute left-1/2 font-pixel"
          style={{
            top: "100%",
            transform: "translateX(-50%)",
            fontSize: Math.max(5, Math.round(cell * 0.16)),
            color: "#FFD700",
            lineHeight: 1,
            letterSpacing: "0.08em",
            textShadow: "0 1px 2px #000",
            whiteSpace: "nowrap",
          }}
        >
          YOU
        </div>
      )}
    </div>
  );
}
