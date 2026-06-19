"use client";

import { useEffect, useRef } from "react";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { RaceSocket } from "../../../lib/racing/RaceSocket";
import type { SfxId } from "../../../lib/sound/SoundEngine";
import type { Gigling } from "../../../lib/racing/types";
import { useLiveRace } from "../../../hooks/useLiveRace";
import { RaceTrack } from "../race/RaceTrack";
import { ItemEventToast } from "../race/ItemEventToast";
import { statusLabel } from "../../../lib/racing/phase";

interface LiveRaceScreenProps {
  raceId: string;
  apiClient: RacingApiClient;
  socket: RaceSocket;
  playSfx: (id: SfxId) => void;
  onViewGigling?: (gigling: Gigling) => void;
}

export function LiveRaceScreen({
  raceId,
  apiClient,
  socket,
  playSfx,
  onViewGigling: _onViewGigling,
}: LiveRaceScreenProps) {
  const { race, state, socketState, items } = useLiveRace(raceId, apiClient, socket);
  const prevStatusRef = useRef<string | null>(null);
  const prevItemCountRef = useRef(0);

  // SFX: race-start when transitioning to in-progress, race-end on resolved
  useEffect(() => {
    if (!race) return;
    const prev = prevStatusRef.current;
    if (prev !== race.status) {
      if (race.status === "in-progress") playSfx("race-start");
      if (race.status === "resolved") playSfx("race-end");
      prevStatusRef.current = race.status;
    }
  }, [race, playSfx]);

  // SFX: item-used when a new item event arrives
  useEffect(() => {
    if (items.length > prevItemCountRef.current) {
      playSfx("item-used");
    }
    prevItemCountRef.current = items.length;
  }, [items, playSfx]);

  const isReconnecting = socketState === "reconnecting" || socketState === "connecting";
  const status = race?.status ?? null;

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel relative overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-3 py-2 border-b border-ink-muted">
        <span className="text-[10px] sm:text-[7px] text-highlight uppercase truncate">
          Race #{raceId.slice(-6)}
        </span>
        <div className="flex items-center gap-2">
          {isReconnecting && (
            <span className="text-[8px] sm:text-[6px] text-ink-muted motion-safe:animate-pulse">
              RECONNECTING…
            </span>
          )}
          {status && (
            <span className="text-[9px] sm:text-[6px] text-ink-muted">
              {statusLabel(status)}
            </span>
          )}
        </div>
      </div>

      {/* Item event toasts */}
      <ItemEventToast events={items} />

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        {state === "loading" && (
          <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted">
            TUNING IN…
          </div>
        )}

        {state === "error" && (
          <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted">
            Connection error
          </div>
        )}

        {state === "ready" && race && status === "open" && (
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-center py-2 text-[9px] sm:text-[6px] text-ink-muted">
              WAITING TO START
            </div>
            <RaceTrack participants={race.participants} />
          </div>
        )}

        {state === "ready" && race && status === "in-progress" && (
          <RaceTrack participants={race.participants} />
        )}

        {state === "ready" && race && (status === "resolved" || status === "cancelled") && (
          <div className="flex flex-col h-full overflow-y-auto px-3 py-2">
            <div className="text-[10px] sm:text-[7px] text-highlight mb-3 text-center">
              {status === "resolved" ? "FINAL STANDINGS" : "CANCELLED"}
            </div>
            {race.result?.standings.map((s) => (
              <div key={s.gigling.id} className="flex items-center gap-2 py-1">
                <span className="text-[9px] sm:text-[6px] text-ink-muted w-4 text-right">
                  {s.rank}
                </span>
                <span className="text-[10px] sm:text-[7px] text-ink flex-1 truncate">
                  {s.gigling.name}
                </span>
                {s.rank === 1 && (
                  <span className="text-[9px] sm:text-[6px] text-highlight">WINNER</span>
                )}
              </div>
            ))}
            {!race.result && (
              <div className="text-[9px] sm:text-[6px] text-ink-muted text-center">
                Results unavailable
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[9px] sm:text-[6px] text-ink-muted">
        ↑↓ MOVE &nbsp; B BACK
      </div>
    </div>
  );
}
