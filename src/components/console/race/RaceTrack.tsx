"use client";

import type { AnimParticipant, RaceAnimState, RaceParticipant } from "../../../lib/racing/types";

const FACTION_COLORS: Record<number, string> = {
  1: "#7c3aed", 2: "#1d4ed8", 3: "#0f766e", 4: "#b45309",
  5: "#15803d", 6: "#be185d", 7: "#c2410c", 8: "#4f46e5",
};

const FACTION_NAMES: Record<number, string> = {
  1: "Crusader", 2: "Overseer", 3: "Athena", 4: "Archon",
  5: "Foxglove", 6: "Summoner", 7: "Chobo", 8: "Gigus",
};

// px, diameter of the pet dot on the lane
const DOT = 7;

interface RaceTrackProps {
  participants?: RaceParticipant[];
  animState?: RaceAnimState | null;
  knownNames?: Map<string, string>;
  playerPetId?: string | null;
}

const RANK_TOP = -9; // px above the lane center where the rank label sits

function AnimLane({
  p,
  knownNames,
  isPreRace,
  isYou,
}: {
  p: AnimParticipant;
  knownNames?: Map<string, string>;
  isPreRace?: boolean;
  isYou?: boolean;
}) {
  const name = knownNames?.get(p.id) ?? `#${p.id}`;
  const isLeading = p.rank === 1;
  const pct = Math.min(97, Math.max(3, p.progress * 100));
  const color = p.color ?? (isLeading ? "var(--color-highlight)" : "#6b7280");
  const rankLabel = isLeading ? "LEADER" : String(p.rank);

  return (
    <div className="flex items-center gap-1.5">
      {/* name — fixed left column; "▶ " prefix + highlight marks the player's own gigling */}
      <span
        className="flex-shrink-0 truncate font-pixel"
        style={{
          width: 52,
          fontSize: 7,
          color: isYou ? "var(--color-highlight)" : isLeading ? "var(--color-ink)" : "var(--color-ink-muted)",
        }}
      >
        {isYou ? `▶ ${name}` : name}
      </span>
      {/* lane — rank label floats above the moving dot */}
      <div className="flex-1 relative" style={{ height: DOT + 18 }}>
        {/* lane line — vertically centered in the lower portion */}
        <div
          className="absolute left-0 right-0"
          style={{ bottom: 4, height: 1, backgroundColor: "var(--color-ink-muted)", opacity: 0.2 }}
        />
        {/* finish marker */}
        <div
          className="absolute right-0"
          style={{ bottom: 1, height: DOT + 6, width: 1, backgroundColor: "var(--color-ink-muted)", opacity: 0.4 }}
        />
        {/* boost >> — just before the dot */}
        {p.speedMultiplier > 1 && (
          <span
            className="absolute font-pixel"
            style={{
              left: `${pct}%`,
              bottom: 4 + DOT / 2,
              transform: "translate(calc(-100% - 2px), 50%)",
              fontSize: 7,
              color: "var(--color-highlight)",
              lineHeight: 1,
            }}
          >
            {">>"}
          </span>
        )}
        {/* rank label above the dot — hidden before the race starts (QUEUING) */}
        {!isPreRace && (
          <span
            className="absolute font-pixel"
            style={{
              left: `${pct}%`,
              top: RANK_TOP + 9,
              transform: "translateX(-50%)",
              fontSize: 6,
              color: isLeading ? "var(--color-highlight)" : "var(--color-ink-muted)",
              lineHeight: 1,
              whiteSpace: "nowrap",
              transition: "left 80ms linear",
            }}
          >
            {rankLabel}
          </span>
        )}
        {/* pet dot */}
        <div
          className="absolute rounded-full"
          style={{
            width: DOT,
            height: DOT,
            bottom: 4 - DOT / 2 + 0.5,
            left: `${pct}%`,
            transform: "translateX(-50%)",
            backgroundColor: color,
            boxShadow: isLeading || isYou ? `0 0 6px ${color}` : undefined,
            transition: "left 80ms linear",
          }}
        />
      </div>
    </div>
  );
}

export function RaceTrack({ participants, animState, knownNames, playerPetId }: RaceTrackProps) {
  // ── Animated mode ──────────────────────────────────────────────────────────
  if (animState && animState.participants.length > 0) {
    // Sort by slot (lobby join order — slot 0 = first to join, never reorders by rank)
    const sorted = [...animState.participants].sort((a, b) => a.slot - b.slot);
    const { segments, trackLengthM, tick, totalTicks } = animState;
    const isPreRace = totalTicks === 0;

    return (
      <div className="flex flex-col h-full overflow-hidden">
        {/* status + tick counter */}
        <div className="flex-shrink-0 flex items-center justify-between px-2 pt-1.5 pb-0.5">
          {isPreRace
            ? <span className="font-pixel motion-safe:animate-pulse" style={{ fontSize: 7, color: "var(--color-ink-muted)" }}>QUEUING…</span>
            : <>
                <span className="font-pixel" style={{ fontSize: 7, color: "var(--color-ink-muted)" }}>RACE IN PROGRESS</span>
                <span className="font-pixel" style={{ fontSize: 7, color: "var(--color-ink-muted)" }}>{tick}/{totalTicks}</span>
              </>
          }
        </div>

        {/* faction segment bar — aligned with the lane track area */}
        {segments.length > 0 && (
          <div className="flex-shrink-0 flex items-center gap-1.5 px-2 pb-1">
            {/* spacers matching rank (12px) + gap (6px) + name (44px) + gap (6px) = 68px */}
            <div style={{ width: 12 + 6 + 44 + 6, flexShrink: 0 }} />
            <div className="flex-1 flex overflow-hidden" style={{ height: 4, borderRadius: 2 }}>
              {segments.map((seg, i) => (
                <div
                  key={i}
                  title={FACTION_NAMES[seg.factionId]}
                  style={{
                    width: `${((seg.endM - seg.startM) / trackLengthM) * 100}%`,
                    backgroundColor: FACTION_COLORS[seg.factionId] ?? "#4b5563",
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* lanes */}
        <div className="flex-1 overflow-y-auto px-2 flex flex-col gap-0.5 py-0.5">
          {sorted.map((p) => (
            <AnimLane
              key={p.id}
              p={p}
              knownNames={knownNames}
              isPreRace={isPreRace}
              isYou={!!playerPetId && p.id === playerPetId}
            />
          ))}
        </div>
      </div>
    );
  }

  // ── Static fallback (open/waiting) ─────────────────────────────────────────
  if (!participants || participants.length === 0) {
    return (
      <div className="flex items-center justify-center h-full font-pixel" style={{ fontSize: 9, color: "var(--color-ink-muted)" }}>
        Waiting for race data…
      </div>
    );
  }

  const sorted = [...participants].sort((a, b) => a.position - b.position);
  return (
    <div className="flex flex-col gap-1.5 px-2 py-2 font-pixel">
      {sorted.map((p) => (
        <div key={p.gigling.id} className="flex items-center gap-2">
          <span style={{ width: 12, fontSize: 9, textAlign: "right", color: p.isLeading ? "var(--color-highlight)" : "var(--color-ink-muted)", flexShrink: 0 }}>
            {p.position}
          </span>
          <span style={{ fontSize: 9, color: p.isLeading ? "var(--color-ink)" : "var(--color-ink-muted)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {p.gigling.name}
          </span>
        </div>
      ))}
    </div>
  );
}
