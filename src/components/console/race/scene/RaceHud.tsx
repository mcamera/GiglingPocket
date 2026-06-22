"use client";

import type { SceneRunner } from "../../../../lib/racing/scene/types";
import { FACTION_COLORS } from "../../../../lib/racing/faction";

interface RaceHudProps {
  runners: SceneRunner[];
  you?: SceneRunner | null;
  showYouOffscreenMarker: boolean;
  youOffscreenDirection?: "left" | "right";
  isReplay: boolean;
}

export function RaceHud({ runners, you, showYouOffscreenMarker, youOffscreenDirection, isReplay }: RaceHudProps) {
  const leader = runners.find((r) => r.isLeader);

  return (
    <>
      {/* Top-left HUD: leader + replay label */}
      <div
        className="absolute top-1 left-1 font-pixel flex flex-col gap-0.5"
        style={{ zIndex: 20, pointerEvents: "none" }}
      >
        {isReplay && (
          <div
            className="px-1 py-0.5 motion-safe:animate-pulse"
            style={{ fontSize: 5, color: "var(--color-highlight)", background: "rgba(0,0,0,0.5)", borderRadius: 2 }}
          >
            REPLAY
          </div>
        )}
        {leader && (
          <div
            className="px-1 py-0.5"
            style={{ fontSize: 5, color: FACTION_COLORS[0] ?? "var(--color-highlight)", background: "rgba(0,0,0,0.5)", borderRadius: 2 }}
          >
            <span style={{ color: "var(--color-highlight)" }}>LEAD </span>
            <span style={{ color: "var(--color-ink)" }}>{leader.name}</span>
          </div>
        )}
      </div>

      {/* Top-right HUD: compact standings (top 3) */}
      <div
        className="absolute top-1 right-1 font-pixel flex flex-col gap-0.5"
        style={{ zIndex: 20, pointerEvents: "none" }}
      >
        {runners
          .slice()
          .sort((a, b) => a.rank - b.rank)
          .slice(0, 3)
          .map((r) => (
            <div
              key={r.id}
              className="px-1 py-0.5 flex gap-1 items-center"
              style={{
                fontSize: 5,
                background: "rgba(0,0,0,0.5)",
                borderRadius: 2,
                color: r.isLeader ? "var(--color-highlight)" : r.isYou ? "white" : "var(--color-ink-muted)",
              }}
            >
              <span style={{ minWidth: 8, textAlign: "right" }}>{r.rank}</span>
              <span style={{ maxWidth: 40, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {r.isYou ? `▶${r.name}` : r.name}
              </span>
            </div>
          ))}
      </div>

      {/* Your Gigling standing (bottom-left when you're not in top 3) */}
      {you && !you.isLeader && you.rank > 3 && (
        <div
          className="absolute bottom-6 left-1 font-pixel px-1 py-0.5"
          style={{ zIndex: 20, pointerEvents: "none", fontSize: 5, background: "rgba(0,0,0,0.5)", borderRadius: 2, color: "white" }}
        >
          YOU #{you.rank}
        </div>
      )}

      {/* Off-screen edge marker for the player's Gigling */}
      {showYouOffscreenMarker && you && (
        <div
          className="absolute font-pixel"
          style={{
            zIndex: 25,
            top: "50%",
            [youOffscreenDirection === "left" ? "left" : "right"]: 4,
            transform: "translateY(-50%)",
            fontSize: 8,
            color: "white",
            background: "rgba(0,0,0,0.6)",
            padding: "2px 3px",
            borderRadius: 3,
            pointerEvents: "none",
          }}
        >
          {youOffscreenDirection === "left" ? "◄" : "►"}
        </div>
      )}
    </>
  );
}
