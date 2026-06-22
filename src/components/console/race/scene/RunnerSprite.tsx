"use client";

import type { SceneRunner } from "../../../../lib/racing/scene/types";

interface RunnerSpriteProps {
  runner: SceneRunner;
  xPx: number;
  yPx: number;
  scale: number;
  reducedMotion: boolean;
}

const BASE_SIZE = 32; // px at scale=1

export function RunnerSprite({ runner, xPx, yPx, scale, reducedMotion }: RunnerSpriteProps) {
  const size = Math.round(BASE_SIZE * scale);
  const { color, isLeader, isYou, isSelected, boosted, rank, finished } = runner;

  return (
    <div
      className="absolute select-none pointer-events-none"
      style={{
        left: xPx,
        top: yPx,
        transform: "translate(-50%, -50%)",
        width: size,
        zIndex: isLeader ? 10 : isYou ? 9 : 5,
      }}
    >
      {/* Boost aura */}
      {boosted && !reducedMotion && (
        <div
          className="absolute inset-0 rounded-full motion-safe:animate-pulse"
          style={{
            background: `radial-gradient(circle, ${color}66 0%, transparent 70%)`,
            transform: "scale(1.8)",
            zIndex: -1,
          }}
        />
      )}

      {/* Sprite body — placeholder pixel circle until real art lands */}
      <div
        className="relative"
        style={{
          width: size,
          height: size,
          borderRadius: "40%",
          backgroundColor: color,
          border: isLeader
            ? "2px solid var(--color-highlight)"
            : isYou
            ? "2px solid white"
            : "1.5px solid rgba(255,255,255,0.3)",
          boxShadow: isLeader || isYou ? `0 0 8px ${color}` : undefined,
          // Gallop animation via step — only when running and motion allowed
          animation:
            !reducedMotion && !finished
              ? "gigling-gallop 0.4s steps(2) infinite"
              : undefined,
        }}
      >
        {/* Eyes */}
        <div
          className="absolute"
          style={{ top: "28%", left: "20%", right: "20%", display: "flex", justifyContent: "space-between" }}
        >
          <div style={{ width: "22%", height: "22%", borderRadius: "50%", background: "white" }} />
          <div style={{ width: "22%", height: "22%", borderRadius: "50%", background: "white" }} />
        </div>
      </div>

      {/* Rank label — hidden pre-race (rank=0 or progress=0 will be filtered by parent) */}
      {rank > 0 && (
        <div
          className="absolute font-pixel text-center w-full"
          style={{
            bottom: "100%",
            fontSize: 6,
            color: isLeader ? "var(--color-highlight)" : "var(--color-ink-muted)",
            lineHeight: 1,
            marginBottom: 1,
            whiteSpace: "nowrap",
          }}
        >
          {isLeader ? "LEAD" : `#${rank}`}
        </div>
      )}

      {/* You marker */}
      {isYou && (
        <div
          className="absolute font-pixel"
          style={{
            top: "100%",
            left: "50%",
            transform: "translateX(-50%)",
            fontSize: 6,
            color: "white",
            marginTop: 1,
            whiteSpace: "nowrap",
          }}
        >
          ▶YOU
        </div>
      )}

      {/* Selection ring */}
      {isSelected && !isYou && (
        <div
          className="absolute inset-0 rounded-full"
          style={{
            border: "1.5px dashed var(--color-highlight)",
            borderRadius: "40%",
            transform: "scale(1.25)",
          }}
        />
      )}

      {/* Boost speed lines */}
      {boosted && !reducedMotion && (
        <div
          className="absolute font-pixel"
          style={{ right: "100%", top: "40%", fontSize: 7, color: "var(--color-highlight)", marginRight: 2 }}
        >
          {">>"}
        </div>
      )}
    </div>
  );
}
