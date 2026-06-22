"use client";

import type { GiglingSummary } from "../../../lib/racing/types";

interface GiglingRowProps {
  gigling: GiglingSummary;
  active?: boolean;
  rank?: number;
  elo?: number;
}

const RARITY_COLOR: Record<string, string> = {
  uncommon: "text-ink-muted",
  rare: "text-highlight",
  epic: "text-highlight",
  legendary: "text-highlight",
  giga: "text-highlight",
};

export function GiglingRow({ gigling, active = false, rank, elo }: GiglingRowProps) {
  return (
    <div
      className={`flex items-center gap-2 px-2 py-1 font-pixel ${active ? "bg-highlight/10" : ""}`}
      aria-selected={active}
    >
      {rank != null && (
        <span className="text-[9px] sm:text-[7px] text-ink-muted w-5 flex-shrink-0 text-right">
          {rank}
        </span>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-[11px] sm:text-[8px] text-ink truncate">{gigling.name}</div>
        <div className="text-[9px] sm:text-[6px] text-ink-muted truncate">
          <span className={RARITY_COLOR[gigling.rarity] ?? "text-ink-muted"}>
            {gigling.rarity.toUpperCase()}
          </span>
          {gigling.faction && (
            <span className="ml-2">{gigling.faction}</span>
          )}
        </div>
      </div>
      {elo != null && (
        <span className="text-[10px] sm:text-[7px] text-highlight flex-shrink-0">{elo}</span>
      )}
      {active && (
        <span className="text-[8px] text-highlight flex-shrink-0">▶</span>
      )}
    </div>
  );
}
