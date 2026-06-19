"use client";

import type { RaceParticipant } from "../../../lib/racing/types";

interface RaceTrackProps {
  participants: RaceParticipant[];
}

const RARITY_DOT: Record<string, string> = {
  uncommon: "bg-ink-muted",
  rare: "bg-highlight",
  epic: "bg-highlight",
  legendary: "bg-highlight",
  giga: "bg-highlight",
};

export function RaceTrack({ participants }: RaceTrackProps) {
  const sorted = [...participants].sort((a, b) => a.position - b.position);

  if (sorted.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted font-pixel">
        Waiting for participants…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 px-2 py-2 font-pixel">
      {sorted.map((p, i) => (
        <div key={p.gigling.id} className="flex items-center gap-2">
          {/* Position badge */}
          <span
            className={`text-[9px] sm:text-[6px] w-4 flex-shrink-0 text-right ${p.isLeading ? "text-highlight" : "text-ink-muted"}`}
          >
            {p.position}
          </span>

          {/* Rarity dot */}
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${RARITY_DOT[p.gigling.rarity] ?? "bg-ink-muted"}`}
          />

          {/* Name */}
          <span
            className={`text-[9px] sm:text-[7px] flex-1 truncate ${p.isLeading ? "text-ink" : "text-ink-muted"}`}
          >
            {p.gigling.name}
          </span>

          {/* Progress bar */}
          <div className="w-[60px] sm:w-[48px] h-[5px] bg-screen border border-ink-muted flex-shrink-0">
            <div
              className={`h-full ${p.isLeading ? "bg-highlight" : "bg-ink-muted"}`}
              style={{ width: `${Math.round(p.phaseProgress * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
