"use client";

import type { MutableRefObject } from "react";
import type { AnimParticipant, RaceAnimState, RaceParticipant } from "../../../lib/racing/types";
import { FACTION_COLORS, FACTION_NAMES } from "../../../lib/racing/faction";
import { RaceScene } from "./scene/RaceScene";

// px, diameter of the pet dot on the lane
const DOT = 7;

interface RaceTrackProps {
  participants?: RaceParticipant[];
  animState?: RaceAnimState | null;
  knownNames?: Map<string, string>;
  playerPetId?: string | null;
  /** Watching an already-resolved race → label the run "REPLAYING". */
  isReplay?: boolean;
  raceTemp?: string | null;
  raceId?: string;
  navRef?: MutableRefObject<((dir: "Up" | "Down") => void) | null>;
  /** SELECT toggles the HUD overlay (set by RaceScene). */
  hudRef?: MutableRefObject<(() => void) | null>;
  /** Freeze every gigling's gait (loading intros). */
  frozen?: boolean;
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

export function RaceTrack({ participants, animState, knownNames, playerPetId, isReplay, raceTemp, raceId, navRef, hudRef, frozen }: RaceTrackProps) {
  // ── Animated mode → delegate to RaceScene ────────────────────────────────
  if (animState && animState.participants.length > 0) {
    return (
      <div className="w-full h-full">
        <RaceScene
          animState={animState}
          raceTemp={raceTemp}
          knownNames={knownNames}
          playerPetId={playerPetId}
          isReplay={isReplay}
          navRef={navRef}
          hudRef={hudRef}
          raceId={raceId}
          frozen={frozen}
        />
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
