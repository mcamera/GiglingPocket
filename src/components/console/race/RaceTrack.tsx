"use client";

import type { AnimParticipant, RaceAnimState, RaceParticipant } from "../../../lib/racing/types";

// Faction colors for track segments
const FACTION_COLORS: Record<number, string> = {
  1: "#7c3aed", // Crusader - violet
  2: "#1d4ed8", // Overseer - blue
  3: "#0f766e", // Athena - teal
  4: "#b45309", // Archon - amber
  5: "#15803d", // Foxglove - green
  6: "#be185d", // Summoner - pink
  7: "#c2410c", // Chobo - orange
  8: "#4f46e5", // Gigus - indigo
};

const FACTION_NAMES: Record<number, string> = {
  1: "Crusader", 2: "Overseer", 3: "Athena", 4: "Archon",
  5: "Foxglove", 6: "Summoner", 7: "Chobo", 8: "Gigus",
};

interface RaceTrackProps {
  participants?: RaceParticipant[];
  animState?: RaceAnimState | null;
  knownNames?: Map<string, string>;
}

const RARITY_DOT: Record<string, string> = {
  uncommon: "bg-ink-muted",
  rare:     "bg-highlight",
  epic:     "bg-highlight",
  legendary:"bg-highlight",
  giga:     "bg-highlight",
};

function AnimLane({ p, trackLengthM, knownNames }: { p: AnimParticipant; trackLengthM: number; knownNames?: Map<string, string> }) {
  const name = knownNames?.get(p.id) ?? `Gigling #${p.id}`;
  const pct = Math.round(p.progress * 100);
  const isLeading = p.rank === 1;
  const boosted = p.speedMultiplier > 1;
  return (
    <div className="flex items-center gap-2">
      <span className={`text-[9px] sm:text-[6px] w-4 flex-shrink-0 text-right ${isLeading ? "text-highlight" : "text-ink-muted"}`}>
        {p.rank}
      </span>
      <span
        className="w-2 h-2 rounded-full flex-shrink-0 border"
        style={{ backgroundColor: p.color ?? (isLeading ? "var(--color-highlight)" : "var(--color-ink-muted)"), borderColor: "transparent" }}
      />
      <span className={`text-[9px] sm:text-[7px] flex-1 truncate ${isLeading ? "text-ink" : "text-ink-muted"}`}>
        {name}
        {boosted && <span className="ml-1 text-[7px] text-highlight">↑</span>}
      </span>
      <div className="w-[64px] sm:w-[48px] h-[5px] bg-screen border border-ink-muted flex-shrink-0 relative overflow-hidden">
        <div
          className="h-full transition-all duration-75"
          style={{
            width: `${pct}%`,
            backgroundColor: p.color ?? (isLeading ? "var(--color-highlight)" : "var(--color-ink-muted)"),
          }}
        />
      </div>
      <span className="text-[7px] text-ink-muted w-6 text-right flex-shrink-0">
        {Math.round(p.positionM)}m
      </span>
    </div>
  );
}

export function RaceTrack({ participants, animState, knownNames }: RaceTrackProps) {
  // Animated mode — use animState when available
  if (animState && animState.participants.length > 0) {
    const sorted = [...animState.participants].sort((a, b) => a.rank - b.rank);
    const { segments, trackLengthM, tick, totalTicks } = animState;

    return (
      <div className="flex flex-col h-full font-pixel overflow-hidden">
        {/* Track segment bar */}
        {segments.length > 0 && (
          <div className="flex-shrink-0 px-2 pt-2 pb-1">
            <div className="flex h-[6px] w-full rounded-sm overflow-hidden">
              {segments.map((seg, i) => {
                const widthPct = ((seg.endM - seg.startM) / trackLengthM) * 100;
                const color = FACTION_COLORS[seg.factionId] ?? "#4b5563";
                return (
                  <div
                    key={i}
                    title={FACTION_NAMES[seg.factionId]}
                    style={{ width: `${widthPct}%`, backgroundColor: color }}
                  />
                );
              })}
            </div>
            <div className="flex justify-between mt-0.5">
              {segments.map((seg, i) => (
                <div
                  key={i}
                  className="text-[6px] text-ink-muted truncate"
                  style={{ width: `${((seg.endM - seg.startM) / trackLengthM) * 100}%`, color: FACTION_COLORS[seg.factionId] ?? undefined }}
                >
                  {FACTION_NAMES[seg.factionId]?.slice(0, 4)}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Progress: tick counter */}
        <div className="flex-shrink-0 px-2 pb-1 flex items-center justify-between">
          <span className="text-[7px] text-ink-muted">RACE IN PROGRESS</span>
          <span className="text-[7px] text-ink-muted">{tick}/{totalTicks}</span>
        </div>

        {/* Lanes */}
        <div className="flex-1 overflow-y-auto px-2 flex flex-col gap-1.5 py-1">
          {sorted.map((p) => (
            <AnimLane key={p.id} p={p} trackLengthM={trackLengthM} knownNames={knownNames} />
          ))}
        </div>
      </div>
    );
  }

  // Fallback: static participant list (open/waiting phase)
  if (!participants || participants.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted font-pixel">
        Waiting for race data…
      </div>
    );
  }

  const sorted = [...participants].sort((a, b) => a.position - b.position);
  return (
    <div className="flex flex-col gap-1.5 px-2 py-2 font-pixel">
      {sorted.map((p) => (
        <div key={p.gigling.id} className="flex items-center gap-2">
          <span className={`text-[9px] sm:text-[6px] w-4 flex-shrink-0 text-right ${p.isLeading ? "text-highlight" : "text-ink-muted"}`}>
            {p.position}
          </span>
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${RARITY_DOT[p.gigling.rarity] ?? "bg-ink-muted"}`} />
          <span className={`text-[9px] sm:text-[7px] flex-1 truncate ${p.isLeading ? "text-ink" : "text-ink-muted"}`}>
            {p.gigling.name}
          </span>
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
