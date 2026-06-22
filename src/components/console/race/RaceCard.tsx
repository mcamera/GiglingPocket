"use client";

import type { Race } from "../../../lib/racing/types";
import { statusLabel } from "../../../lib/racing/phase";

interface RaceCardProps {
  race: Race;
  active?: boolean;
}

const STATUS_COLOR: Record<string, string> = {
  open: "text-highlight",
  "in-progress": "text-ink",
  resolved: "text-ink-muted",
  cancelled: "text-ink-muted",
};

export function RaceCard({ race, active = false }: RaceCardProps) {
  // Spectator race list: a finished race can be watched, so surface "REPLAY".
  const label = race.status === "resolved" ? "REPLAY" : statusLabel(race.status);
  const colorClass = STATUS_COLOR[race.status] ?? "text-ink-muted";

  return (
    <div
      className={`w-full flex items-center gap-2 px-2 py-2 border-b border-ink-muted/30 font-pixel ${active ? "bg-highlight/10" : ""}`}
      aria-selected={active}
    >
      {active && <span className="text-[10px] text-highlight flex-shrink-0">▶</span>}
      {!active && <span className="w-3 flex-shrink-0" />}

      <div className="flex-1 min-w-0">
        <div className="text-[13px] sm:text-[9px] text-ink truncate">
          Race #{race.id.slice(-6)}
        </div>
        <div className="text-[12px] sm:text-[7px] text-ink-muted">
          {race.participantCount} giglings
        </div>
      </div>

      <span className={`text-[12px] sm:text-[7px] flex-shrink-0 ${colorClass}`}>
        {label}
      </span>
    </div>
  );
}
