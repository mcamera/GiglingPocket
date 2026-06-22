"use client";

import type { Gigling } from "../../../lib/racing/types";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import { StatBar } from "../race/StatBar";
import { useUsernames } from "../../../hooks/useUsernames";

interface GiglingDetailScreenProps {
  gigling: Gigling;
  apiClient: RacingApiClient;
}

const RARITY_LABELS: Record<string, string> = {
  uncommon: "UNCOMMON",
  rare: "RARE",
  epic: "EPIC",
  legendary: "LEGENDARY",
  giga: "GIGA",
};

function Stars({ count }: { count: 1 | 2 | 3 }) {
  return <span className="text-highlight">{"★".repeat(count)}</span>;
}

export function GiglingDetailScreen({ gigling, apiClient }: GiglingDetailScreenProps) {
  const usernames = useUsernames([gigling.ownerAddress], apiClient);
  const username = gigling.ownerAddress ? usernames.get(gigling.ownerAddress.toLowerCase()) ?? null : null;
  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-ink-muted px-3 pt-3 pb-2">
        <div className="text-ink text-[16px] sm:text-[12px] truncate">{username ?? gigling.name}</div>
        {username && (
          <div className="text-ink-muted text-[12px] sm:text-[7px] truncate">{gigling.name}</div>
        )}
        <div className="flex items-center gap-3 mt-1">
          <span className="text-[12px] sm:text-[7px] text-highlight">
            {RARITY_LABELS[gigling.rarity] ?? gigling.rarity.toUpperCase()}
          </span>
          {gigling.faction && (
            <span className="text-[12px] sm:text-[7px] text-ink-muted">{gigling.faction}</span>
          )}
          {gigling.gender && (
            <span className="text-[12px] sm:text-[7px] text-ink-muted">{gigling.gender}</span>
          )}
          {gigling.elo != null && (
            <span className="text-[12px] sm:text-[7px] text-ink ml-auto">ELO {gigling.elo}</span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="flex-shrink-0 px-3 pt-3 pb-2 space-y-2 border-b border-ink-muted">
        <StatBar label="START" value={gigling.stats.start} />
        <StatBar label="SPEED" value={gigling.stats.speed} />
        <StatBar label="STAMINA" value={gigling.stats.stamina} />
        <StatBar label="FINISH" value={gigling.stats.finish} />
      </div>

      {/* Traits + track preference */}
      <div className="flex-1 px-3 pt-3 min-h-0 overflow-y-auto overflow-x-hidden">
        {gigling.trackPreference && (
          <div className="mb-3">
            <div className="text-[12px] sm:text-[7px] text-ink-muted uppercase mb-1">Track</div>
            <div className="text-[13px] sm:text-[9px] text-ink">{gigling.trackPreference}</div>
          </div>
        )}
        {gigling.traits.length > 0 && (
          <div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted uppercase mb-2">Traits</div>
            <div className="space-y-1">
              {gigling.traits.map((trait, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-[13px] sm:text-[9px] text-ink">{trait.name}</span>
                  <Stars count={trait.stars} />
                </div>
              ))}
            </div>
          </div>
        )}
        {gigling.traits.length === 0 && !gigling.trackPreference && (
          <div className="text-[12px] sm:text-[7px] text-ink-muted">No additional data</div>
        )}
      </div>

      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted">
        B BACK
      </div>
    </div>
  );
}
