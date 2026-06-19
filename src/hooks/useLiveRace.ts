"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { RaceSocket } from "../lib/racing/RaceSocket";
import type { ConnectionState } from "../lib/racing/RaceSocket";
import type { ItemEvent, Race } from "../lib/racing/types";
import { toItemEvent, toRace } from "../lib/racing/mappers";

type LiveRaceState = "loading" | "ready" | "error";

const POLL_INTERVAL_MS = 3_000;
const TOAST_DURATION_MS = 4_000;

export function useLiveRace(
  raceId: string,
  apiClient: RacingApiClient,
  socket: RaceSocket,
) {
  const [race, setRace] = useState<Race | null>(null);
  const [state, setState] = useState<LiveRaceState>("loading");
  const [socketState, setSocketState] = useState<ConnectionState>(socket.state);
  const [items, setItems] = useState<ItemEvent[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const seenItemIds = useRef<Set<string>>(new Set());

  const addItem = useCallback((raw: unknown) => {
    const evt = toItemEvent(raw);
    if (!evt || seenItemIds.current.has(evt.id)) return;
    seenItemIds.current.add(evt.id);
    setItems((prev) => [...prev, evt]);
    setTimeout(() => {
      setItems((prev) => prev.filter((e) => e.id !== evt.id));
    }, TOAST_DURATION_MS);
  }, []);

  const fetchState = useCallback(async () => {
    if (!raceId) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const raw = await apiClient.getRaceState(raceId, ctrl.signal);
      setRace(toRace(raw));
      setState("ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        if (state !== "ready") setState("error");
      }
    }
  }, [raceId, apiClient, state]);

  const startPolling = useCallback(() => {
    if (pollRef.current) return;
    pollRef.current = setInterval(fetchState, POLL_INTERVAL_MS);
  }, [fetchState]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!raceId) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchState();

    const unsub = socket.onStateChange((s) => {
      setSocketState(s);
      if (s === "connecting" || s === "reconnecting") {
        startPolling();
      } else if (s === "connected") {
        stopPolling();
      }
    });

    const sub = socket.subscribeRace(raceId, {
      onTick: (raw) => {
        const updated = toRace(raw);
        if (updated.id !== "unknown") setRace(updated);
      },
      onBroadcast: (raw) => {
        const updated = toRace(raw);
        if (updated.id !== "unknown") {
          setRace(updated);
          setState("ready");
        } else {
          fetchState();
        }
      },
      onItem: addItem,
    });

    return () => {
      unsub();
      sub.unsubscribe();
      stopPolling();
      abortRef.current?.abort();
    };
  }, [raceId, socket, fetchState, addItem, startPolling, stopPolling]);

  return { race, state, socketState, items };
}
