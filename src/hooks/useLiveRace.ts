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

// Gigaverse race-state API may wrap the race in { success, race: {...} } or { success, state: {...} }
function unwrapRaceState(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const r = raw as Record<string, unknown>;
  // If the object has an `id` or `phase` field it's already the race; return as-is
  if (r.id != null || r.phase != null || r.raceId != null) return raw;
  // Try common wrapper keys
  return r.race ?? r.state ?? r.data ?? raw;
}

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
  // Refs so callbacks never close over stale state values
  const raceStatusRef = useRef<string | null>(null);
  const liveStateRef = useRef<LiveRaceState>("loading");

  // Keep refs in sync with state
  useEffect(() => { liveStateRef.current = state; }, [state]);
  useEffect(() => { raceStatusRef.current = race?.status ?? null; }, [race?.status]);

  const addItem = useCallback((raw: unknown) => {
    const evt = toItemEvent(raw);
    if (!evt || seenItemIds.current.has(evt.id)) return;
    seenItemIds.current.add(evt.id);
    setItems((prev) => [...prev, evt]);
    setTimeout(() => {
      setItems((prev) => prev.filter((e) => e.id !== evt.id));
    }, TOAST_DURATION_MS);
  }, []);

  // fetchState no longer depends on `state` — avoids re-creating on every transition,
  // which was causing the main effect to re-run and abort in-flight fetches / re-subscribe
  // the socket every time state changed (loading → ready).
  const fetchState = useCallback(async () => {
    if (!raceId) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      console.log(`[LiveRace] fetchState → GET race-state raceId=${raceId}`);
      const raw = await apiClient.getRaceState(raceId, ctrl.signal);
      console.log("[LiveRace] fetchState ← raw response:", raw);
      const unwrapped = unwrapRaceState(raw);
      console.log("[LiveRace] fetchState ← unwrapped:", unwrapped);
      const mapped = toRace(unwrapped);
      console.log("[LiveRace] fetchState ← toRace:", { id: mapped.id, status: mapped.status, phase: (unwrapped as Record<string,unknown>)?.phase, participants: mapped.participants.length });
      setRace(mapped);
      setState("ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        console.warn("[LiveRace] fetchState error:", e);
        // Don't overwrite "ready" with "error" on a background poll failure
        if (liveStateRef.current !== "ready") setState("error");
      }
    }
  }, [raceId, apiClient]); // `state` intentionally excluded — use liveStateRef instead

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

  // Poll while the race is "open" so the participant list stays fresh;
  // stop once it moves to resolving/resolved (socket ticks take over)
  useEffect(() => {
    console.log(`[LiveRace] race.status changed → ${race?.status ?? "null"}`);
    if (race?.status === "open") {
      startPolling();
    } else if (race?.status === "resolving" || race?.status === "resolved") {
      stopPolling();
    }
  }, [race?.status, startPolling, stopPolling]);

  useEffect(() => {
    if (!raceId) return;

    console.log(`[LiveRace] mount — raceId=${raceId}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchState();

    const unsub = socket.onStateChange((s) => {
      console.log(`[LiveRace] socket state → ${s}`);
      setSocketState(s);
      if (s === "connecting" || s === "reconnecting") {
        startPolling();
      } else if (s === "connected" && raceStatusRef.current !== "open") {
        stopPolling();
      }
    });

    const sub = socket.subscribeRace(raceId, {
      onTick: (raw) => {
        console.log("[LiveRace] socket onTick raw:", raw);
        const updated = toRace(raw);
        console.log("[LiveRace] socket onTick mapped:", { id: updated.id, status: updated.status, participants: updated.participants.length });
        if (updated.id !== "unknown") {
          setRace(updated);
          // Ticks arrive during RESOLVING — transition to ready even if REST fetch failed
          setState("ready");
        } else {
          console.warn("[LiveRace] onTick produced unknown race — ignoring");
        }
      },
      onBroadcast: (raw) => {
        console.log("[LiveRace] socket onBroadcast raw:", raw);
        const updated = toRace(raw);
        console.log("[LiveRace] socket onBroadcast mapped:", { id: updated.id, status: updated.status, participants: updated.participants.length });
        if (updated.id !== "unknown") {
          setRace(updated);
          setState("ready");
        } else {
          console.warn("[LiveRace] onBroadcast produced unknown race — falling back to fetchState");
          void fetchState();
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
