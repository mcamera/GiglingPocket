"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { RaceSocket } from "../lib/racing/RaceSocket";
import type { Race } from "../lib/racing/types";
import { toRace } from "../lib/racing/mappers";

type RaceListState = "loading" | "ready" | "empty" | "error";
export type RaceListMode = "live" | "replays";

const LOBBY_REFRESH_MS = 15_000;

// live = joinable/watchable now (open or in-progress); replays = finished races
function matchesMode(status: Race["status"], mode: RaceListMode): boolean {
  return mode === "replays"
    ? status === "resolved"
    : status === "open" || status === "resolving";
}

export function useRaceList(
  apiClient: RacingApiClient,
  socket: RaceSocket,
  mode: RaceListMode = "live",
) {
  const [races, setRaces] = useState<Race[]>([]);
  const [state, setState] = useState<RaceListState>("loading");
  const abortRef = useRef<AbortController | null>(null);

  const fetchRaces = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const raw = await apiClient.listRaces(ctrl.signal);
      const r = raw as Record<string, unknown> | null;
      const rawList = (Array.isArray(raw) ? raw : (r?.races ?? r?.data)) as unknown[] | undefined;
      // Log raw race fields to identify name/creator for unrecognised race types
      if (process.env.NODE_ENV !== "production" && rawList) {
        rawList.forEach((item) => {
          const i = item as Record<string, unknown>;
          console.log(`[RaceList] raw id=${i.id} name=${i.name} creator=${i.creator} entryFee=${i.entryFee} trackLength=${i.trackLength} phase=${i.phase} isPrivate=${i.isPrivate}`);
        });
      }
      const list = rawList?.map(toRace) as Race[] | undefined;
      const filtered = (list ?? []).filter((r) => matchesMode(r.status, mode));
      setRaces(filtered);
      setState(filtered.length === 0 ? "empty" : "ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error");
    }
  }, [apiClient, mode]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchRaces();

    const sub = socket.subscribeLobby({
      onSnapshot: () => fetchRaces(),
      onRaceUpdated: () => fetchRaces(),
    });

    const interval = setInterval(fetchRaces, LOBBY_REFRESH_MS);
    return () => {
      sub.unsubscribe();
      clearInterval(interval);
      abortRef.current?.abort();
    };
  }, [socket, fetchRaces]);

  return { races, state };
}
