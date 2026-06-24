"use client";

import type { SceneRunner } from "../../../../lib/racing/scene/types";
import type { TrackSegment } from "../../../../lib/racing/types";
import { FACTION_COLORS } from "../../../../lib/racing/faction";

interface RaceProgressBarProps {
  segments: TrackSegment[];
  trackLengthM: number;
  runners: SceneRunner[];
}

/** Full-track progress bar: faction-coloured segments + a dot per gigling (old-style). */
export function RaceProgressBar({ segments, trackLengthM, runners }: RaceProgressBarProps) {
  const len = trackLengthM > 0 ? trackLengthM : 1;
  const pct = (m: number) => Math.max(0, Math.min(100, (m / len) * 100));

  return (
    <div className="absolute left-2 right-2 top-1" style={{ zIndex: 21, pointerEvents: "none" }}>
      <div
        className="relative"
        style={{
          height: 11,
          borderRadius: 6,
          overflow: "hidden",
          background: "rgba(0,0,0,0.5)",
          border: "1px solid rgba(255,255,255,0.25)",
        }}
      >
        {/* Faction-coloured segments */}
        {segments.map((seg, i) => {
          const left = pct(seg.startM);
          const w = pct(seg.endM) - left;
          return (
            <div
              key={i}
              className="absolute top-0 bottom-0"
              style={{ left: `${left}%`, width: `${w}%`, background: `${FACTION_COLORS[seg.factionId] ?? "#4b5563"}aa` }}
            />
          );
        })}

        {/* Finish line at the far right */}
        <div
          className="absolute top-0 bottom-0"
          style={{ right: 0, width: 2, background: "repeating-linear-gradient(0deg,#fff 0 2px,#000 2px 4px)" }}
        />

        {/* One dot per gigling at its track position */}
        {runners.map((r) => {
          const d = r.isLeader ? 7 : 6;
          return (
            <div
              key={r.id}
              className="absolute"
              style={{
                left: `${pct(r.positionM)}%`,
                top: "50%",
                width: d,
                height: d,
                borderRadius: "50%",
                background: r.color,
                border: r.isYou ? "1px solid #fff" : "1px solid rgba(0,0,0,0.65)",
                transform: "translate(-50%,-50%)",
                boxShadow: r.isLeader ? "0 0 3px #fbbf24" : undefined,
                zIndex: r.isLeader ? 3 : r.isYou ? 2 : 1,
                transition: "left 80ms linear",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
