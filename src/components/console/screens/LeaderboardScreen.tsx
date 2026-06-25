"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { Gigling } from "../../../lib/racing/types";
import { toGigling } from "../../../lib/racing/mappers";
import { useLeaderboard } from "../../../hooks/useLeaderboard";
import { GiglingRow } from "../race/GiglingRow";

interface LeaderboardScreenProps {
  focusIndex: number;
  apiClient: RacingApiClient;
  onSelectGigling: (gigling: Gigling) => void;
  onFocusCountChange?: (count: number) => void;
  /** Set by the screen so ConsoleShell's A button selects the focused row. */
  actionRef?: RefObject<(() => void) | null>;
}


export function LeaderboardScreen({ focusIndex, apiClient, onSelectGigling, onFocusCountChange, actionRef }: LeaderboardScreenProps) {
  const { rows, state } = useLeaderboard(apiClient);
  const [fetchingId, setFetchingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Report row count so the D-pad can move focus across the whole list.
  useEffect(() => {
    if (state === "ready") onFocusCountChange?.(rows.length || 1);
  }, [state, rows.length, onFocusCountChange]);

  // Scroll the focused row into view as the D-pad moves.
  useEffect(() => {
    itemRefs.current[focusIndex]?.scrollIntoView({ block: "nearest" });
  }, [focusIndex]);

  const handleSelect = async (giglingId: string) => {
    if (fetchingId) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setFetchingId(giglingId);
    try {
      // Use the full profile endpoint (name, rarity, faction, racePublic stats) —
      // the same source the roster uses. /pets/{id}/stats returns a { success, stats }
      // envelope toGigling can't read, which produced the "#unknown / all-zero" detail.
      const raw = await apiClient.getPetProfiles([giglingId], ctrl.signal);
      const r = raw as Record<string, unknown> | null;
      const list = Array.isArray(raw) ? raw : ((r?.pets ?? r?.data ?? r?.profiles) as unknown[] | undefined);
      const profile = Array.isArray(list) ? list[0] : raw;
      const gigling = toGigling(profile as Record<string, unknown>);
      onSelectGigling(gigling);
    } catch {
      // ignore
    } finally {
      setFetchingId(null);
    }
  };

  // Expose "select focused row" so ConsoleShell can trigger it on A.
  useEffect(() => {
    if (!actionRef) return;
    actionRef.current = () => {
      const row = rows[focusIndex];
      if (row) void handleSelect(row.giglingId);
    };
  });

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel">
      {/* Header */}
      <div className="flex-shrink-0 px-3 py-2 border-b border-ink-muted">
        <div className="text-[18px] sm:text-[12px] text-highlight uppercase tracking-widest">
          ELO Leaderboard
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {state === "loading" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </div>
        )}

        {state === "error" && (
          <div className="flex flex-col items-center justify-center h-full gap-2 px-4">
            <div className="text-[13px] sm:text-[9px] text-ink-muted">Load failed</div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
              Check connection and try again
            </div>
          </div>
        )}

        {state === "ready" && rows.length === 0 && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted">
            No leaderboard data
          </div>
        )}

        {state === "ready" && rows.length > 0 && (
          <ul className="divide-y divide-ink-muted/20">
            {rows.map((row, i) => (
              <li key={row.giglingId}>
                <button
                  ref={(el) => { itemRefs.current[i] = el; }}
                  className={[
                    "w-full text-left flex items-center gap-2 px-3 py-[6px]",
                    "transition-colors",
                    i === focusIndex
                      ? "bg-highlight/10 border-l-2 border-highlight"
                      : "hover:bg-ink-muted/5",
                    fetchingId === row.giglingId ? "opacity-50" : "",
                  ].join(" ")}
                  onClick={() => handleSelect(row.giglingId)}
                  disabled={!!fetchingId}
                  tabIndex={-1}
                  aria-label={`${row.gigling.name}, rank ${row.rank}, ELO ${row.elo}`}
                >
                  <div className="flex-1 min-w-0">
                    <GiglingRow
                      gigling={row.gigling}
                      active={i === focusIndex}
                      elo={row.elo}
                      rank={row.rank}
                      playerName={row.username}
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
        ↑↓ MOVE &nbsp; A SELECT &nbsp; B BACK
      </div>
    </div>
  );
}
