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
  /** When set, fetch this wallet's full race history (getRacesByAddress) instead of the lobby. */
  address?: string | null,
) {
  const [races, setRaces] = useState<Race[]>([]);
  const [state, setState] = useState<RaceListState>("loading");
  const abortRef = useRef<AbortController | null>(null);

  const fetchRaces = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const raw = address
        ? await apiClient.getRacesByAddress(address, ctrl.signal)
        : await apiClient.listRaces(ctrl.signal);
      const r = raw as Record<string, unknown> | null;
      const rawList = (Array.isArray(raw) ? raw : (r?.races ?? r?.data)) as unknown[] | undefined;
      const list = rawList?.map(toRace) as Race[] | undefined;
      const filtered = (list ?? []).filter((r) => matchesMode(r.status, mode));
      setRaces(filtered);
      setState(filtered.length === 0 ? "empty" : "ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error");
    }
  }, [apiClient, mode, address]);

  useEffect(() => {
    // History mode (address set): no lobby socket — wallet history rarely changes mid-session.
    if (address) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void fetchRaces();
      return () => {
        abortRef.current?.abort();
      };
    }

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
  }, [socket, fetchRaces, address]);

  return { races, state };
}
