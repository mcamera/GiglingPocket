"use client";

import { useEffect, useRef, useState } from "react";
import type { SceneRunner } from "../../../../lib/racing/scene/types";

interface RaceHudProps {
  runners: SceneRunner[];
  you?: SceneRunner | null;
  showYouOffscreenMarker: boolean;
  youOffscreenDirection?: "left" | "right";
  /** Available vertical space (px) between the progress bar and the crowd zone. */
  hudMaxHeightPx?: number;
}

// Exponential smoothing factor for the per-gigling speed readout (0 = frozen, 1 = raw).
const SPEED_SMOOTH = 0.4;
// Speed is resampled at most this often (s) and held — not zeroed — when a gigling stops
// moving briefly (stream stutter), so the readout doesn't flicker to 0.
const SPEED_SAMPLE_S = 0.15;

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function RaceHud({ runners, you, showYouOffscreenMarker, youOffscreenDirection, hudMaxHeightPx }: RaceHudProps) {
  // ── Speed (m/s) from position deltas over real time ──
  const prevRef = useRef<{ t: number; pos: Map<string, number> }>({ t: 0, pos: new Map() });
  const [speeds, setSpeeds] = useState<Map<string, number>>(new Map());

  // ── Gap-to-leader: frozen the moment each gigling crosses the line ──
  const [firstFinishAt, setFirstFinishAt] = useState<number | null>(null);
  const [lockedGaps, setLockedGaps] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    const now = nowMs();

    // Lock the gap for any gigling that just finished (progress >= 1). The first finisher
    // sets the reference time; everyone else's gap = their finish time minus that.
    let newFirst = firstFinishAt;
    const newlyFinished: Array<[string, number]> = [];
    for (const r of [...runners].sort((a, b) => a.rank - b.rank)) {
      if (r.progress >= 1 && !lockedGaps.has(r.id)) {
        if (newFirst === null) newFirst = now;
        newlyFinished.push([r.id, (now - newFirst) / 1000]);
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (newFirst !== firstFinishAt) setFirstFinishAt(newFirst);
    if (newlyFinished.length) {
      setLockedGaps((prev) => {
        const next = new Map(prev);
        for (const [id, v] of newlyFinished) next.set(id, v);
        return next;
      });
    }

    // Speed sampling (gated; held when not moving).
    const prev = prevRef.current;
    const dt = (now - prev.t) / 1000;
    if (prev.t === 0 || dt >= SPEED_SAMPLE_S) {
      if (prev.t > 0) {
        setSpeeds((prevSpeeds) => {
          const next = new Map(prevSpeeds);
          for (const r of runners) {
            const p0 = prev.pos.get(r.id);
            if (p0 != null) {
              const inst = (r.positionM - p0) / dt;
              if (inst > 0.05) {
                const old = prevSpeeds.get(r.id) ?? inst;
                next.set(r.id, old * (1 - SPEED_SMOOTH) + inst * SPEED_SMOOTH);
              }
            }
          }
          return next;
        });
      }
      prevRef.current = { t: now, pos: new Map(runners.map((r) => [r.id, r.positionM])) };
    }
  }, [runners, firstFinishAt, lockedGaps]);

  const sorted = runners.slice().sort((a, b) => a.rank - b.rank);
  const leader = sorted[0] ?? null;
  const leaderSpeed = leader ? speeds.get(leader.id) ?? 0 : 0;

  function gapLabel(r: SceneRunner): string {
    const locked = lockedGaps.get(r.id);
    if (locked != null) return locked < 0.05 ? "LEAD" : `+${locked.toFixed(1)}s`;
    if (leader && r.id === leader.id) return "LEAD";
    // After the leader has crossed, count up live until this gigling finishes (then it locks).
    if (firstFinishAt != null) return `+${((nowMs() - firstFinishAt) / 1000).toFixed(1)}s`;
    if (!leader || leaderSpeed <= 0.1) return "—";
    return `+${((leader.positionM - r.positionM) / leaderSpeed).toFixed(1)}s`;
  }

  // Dynamically shrink font to fit all rows within the available vertical space.
  const BASE_FONT = 11;
  const LINE_HEIGHT = 1.4;
  const PADDING_V = 8; // 4px top + 4px bottom
  const fontSize = hudMaxHeightPx && runners.length > 0
    ? Math.min(BASE_FONT, Math.floor((hudMaxHeightPx - PADDING_V) / (runners.length * LINE_HEIGHT)))
    : BASE_FONT;

  return (
    <>
      {/* Standings HUD — left edge, below the progress bar · pos · name · speed · gap to 1st */}
      <div
        className="absolute left-1 font-pixel"
        style={{
          zIndex: 20,
          top: 16,
          pointerEvents: "none",
          fontSize: Math.max(6, fontSize),
          lineHeight: LINE_HEIGHT,
          background: "rgba(0,0,0,0.62)",
          borderRadius: 4,
          padding: "4px 6px",
          maxWidth: "86%",
        }}
      >
        {sorted.map((r) => (
          <div
            key={r.id}
            className="flex items-center gap-1.5"
            style={{
              whiteSpace: "nowrap",
              ...(r.isSelected ? { outline: "1.5px solid #FFD700", borderRadius: 2, padding: "0 2px" } : {}),
            }}
          >
            {/* position */}
            <span style={{ flexShrink: 0, flexBasis: 14, textAlign: "right", color: r.isLeader ? "var(--color-highlight)" : "var(--color-ink-muted)" }}>
              {r.rank}
            </span>
            {/* faction colour dot */}
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: r.color, flexShrink: 0 }} />
            {/* username / name */}
            <span
              style={{
                flex: 1,
                minWidth: 0,
                maxWidth: 100,
                overflow: "hidden",
                textOverflow: "ellipsis",
                color: r.isYou ? "white" : "var(--color-ink)",
              }}
            >
              {r.name}
            </span>
            {/* speed */}
            <span style={{ flexShrink: 0, flexBasis: 52, textAlign: "right", color: "var(--color-ink-muted)" }}>
              {(speeds.get(r.id) ?? 0).toFixed(1)}
              <span style={{ opacity: 0.6 }}> m/s</span>
            </span>
            {/* gap to first */}
            <span style={{ flexShrink: 0, flexBasis: 46, textAlign: "right", color: r.isLeader ? "var(--color-highlight)" : "var(--color-ink-muted)" }}>
              {gapLabel(r)}
            </span>
          </div>
        ))}
      </div>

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
