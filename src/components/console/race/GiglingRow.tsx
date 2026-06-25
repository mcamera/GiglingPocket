"use client";

import type { GiglingSummary } from "../../../lib/racing/types";

interface GiglingRowProps {
  gigling: GiglingSummary;
  active?: boolean;
  rank?: number;
  elo?: number;
  /** When set (e.g. leaderboard), the player's username is the prominent title
   *  and the gigling code drops to the secondary line. */
  playerName?: string | null;
}

const RARITY_COLOR: Record<string, string> = {
  uncommon: "text-ink-muted",
  rare: "text-highlight",
  epic: "text-highlight",
  legendary: "text-highlight",
  giga: "text-highlight",
};

export function GiglingRow({ gigling, active = false, rank, elo, playerName }: GiglingRowProps) {
  const title = playerName ?? gigling.name;
  return (
    <div
      className={`flex items-center gap-2 px-2 py-1 font-pixel ${active ? "bg-highlight/10" : ""}`}
      aria-selected={active}
    >
      {/* Selection arrow — left edge, space reserved so rows don't shift */}
      <span
        className={`text-[10px] w-2 flex-shrink-0 ${active ? "text-highlight" : "text-transparent"}`}
        aria-hidden="true"
      >
        ▶
      </span>
      {rank != null && (
        <span className="text-[12px] sm:text-[9px] text-ink-muted w-5 flex-shrink-0 text-right">
          {rank}
        </span>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-[14px] sm:text-[10px] text-ink truncate">{title}</div>
        <div className="text-[12px] sm:text-[7px] text-ink-muted truncate">
          {playerName && <span className="mr-2">{gigling.name}</span>}
          <span className={RARITY_COLOR[gigling.rarity] ?? "text-ink-muted"}>
            {gigling.rarity.toUpperCase()}
          </span>
          {gigling.faction && (
            <span className="ml-2">{gigling.faction}</span>
          )}
        </div>
      </div>
      {elo != null && (
        <span className="text-[13px] sm:text-[9px] text-highlight flex-shrink-0">{elo}</span>
      )}
    </div>
  );
}
