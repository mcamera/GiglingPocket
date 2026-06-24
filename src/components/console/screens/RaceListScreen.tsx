"use client";

import { useEffect, useMemo, useRef } from "react";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { RaceSocket } from "../../../lib/racing/RaceSocket";
import { useRaceList, type RaceListMode } from "../../../hooks/useRaceList";
import { RaceCard } from "../race/RaceCard";

interface RaceListScreenProps {
  focusIndex: number;
  apiClient: RacingApiClient;
  socket: RaceSocket;
  onSelectRace: (raceId: string) => void;
  onFocusCountChange?: (count: number) => void;
  onRaceIdsChange?: (ids: string[]) => void;
  /** "live" = open/in-progress (default); "replays" = finished races. */
  mode?: RaceListMode;
  /** When set, only show races where a participant's ownerAddress matches (case-insensitive). */
  walletAddress?: string | null;
}

export function RaceListScreen({
  focusIndex,
  apiClient,
  socket,
  onSelectRace,
  onFocusCountChange,
  onRaceIdsChange,
  mode = "live",
  walletAddress,
}: RaceListScreenProps) {
  const { races: allRaces, state } = useRaceList(apiClient, socket, mode);
  // Memoize the filtered list so its identity is stable across renders — otherwise the
  // effect below (deps include `races`) would re-run every render → setState loop.
  const races = useMemo(
    () =>
      walletAddress
        ? allRaces.filter((r) =>
            r.participants.some(
              (p) => p.gigling.ownerAddress?.toLowerCase() === walletAddress.toLowerCase(),
            ),
          )
        : allRaces,
    [allRaces, walletAddress],
  );
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    onFocusCountChange?.(races.length || 1);
    onRaceIdsChange?.(races.map((r) => r.id));
  }, [races, onFocusCountChange, onRaceIdsChange]);

  useEffect(() => {
    itemRefs.current[focusIndex]?.scrollIntoView({ block: "nearest" });
  }, [focusIndex]);

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel">
      <div className="flex-shrink-0 flex items-center justify-between px-3 py-2 border-b border-ink-muted">
        <span className="text-[18px] sm:text-[12px] text-highlight uppercase tracking-widest">
          {mode === "replays" ? "Replays" : "Live Races"}
        </span>
        {state === "loading" && (
          <span className="text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </span>
        )}
        {state === "ready" && (
          <span className="text-[12px] sm:text-[7px] text-ink-muted">{races.length} races</span>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {state === "loading" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted">
            TUNING IN…
          </div>
        )}

        {state === "empty" && (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-4">
            <div className="text-[13px] sm:text-[9px] text-ink-muted text-center">
              {mode === "replays" && walletAddress ? "No replays for your wallet" : mode === "replays" ? "No finished races yet" : "No races right now"}
            </div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
              Check back soon
            </div>
          </div>
        )}

        {state === "error" && (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-4">
            <div className="text-[13px] sm:text-[9px] text-ink-muted text-center">
              Connection error
            </div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
              Check your connection and try again
            </div>
          </div>
        )}

        {state === "ready" &&
          races.map((race, i) => (
            <button
              key={race.id}
              ref={(el) => { itemRefs.current[i] = el; }}
              className="w-full text-left"
              onClick={() => onSelectRace(race.id)}
              tabIndex={-1}
            >
              <RaceCard race={race} active={i === focusIndex} />
            </button>
          ))}
      </div>

      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
        ↑↓ MOVE &nbsp; A ENTER &nbsp; B BACK
      </div>
    </div>
  );
}
