"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { RaceSocket } from "../lib/racing/RaceSocket";
import type { ConnectionState } from "../lib/racing/RaceSocket";
import type { ItemEvent, Race } from "../lib/racing/types";
import { toItemEvent, toRace } from "../lib/racing/mappers";

type LiveRaceState = "loading" | "ready" | "error";

export interface DebugEntry { ts: string; msg: string }

const POLL_INTERVAL_MS = 3_000;
const TOAST_DURATION_MS = 4_000;
const MAX_LOG = 60;

function now() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}:${String(d.getSeconds()).padStart(2,"0")}.${String(d.getMilliseconds()).padStart(3,"0")}`;
}

function serialize(v: unknown): string {
  if (v === null || v === undefined) return String(v);
  if (typeof v === "string") return v;
  try {
    const s = JSON.stringify(v);
    return s.length > 200 ? s.slice(0, 200) + "…" : s;
  } catch { return String(v); }
}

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
  const [debugLog, setDebugLog] = useState<DebugEntry[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const seenItemIds = useRef<Set<string>>(new Set());
  // Refs so callbacks never close over stale state values
  const raceStatusRef = useRef<string | null>(null);
  const liveStateRef = useRef<LiveRaceState>("loading");

  const log = useCallback((msg: string) => {
    const entry: DebugEntry = { ts: now(), msg };
    console.log(`[LiveRace] ${entry.ts} ${msg}`);
    setDebugLog((prev) => {
      const next = [...prev, entry];
      return next.length > MAX_LOG ? next.slice(next.length - MAX_LOG) : next;
    });
  }, []);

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

  const fetchState = useCallback(async () => {
    if (!raceId) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      log(`GET race-state id=${raceId}`);
      let raw: unknown;
      try {
        raw = await apiClient.getRaceState(raceId, ctrl.signal);
        log(`← race-state keys=${Object.keys(raw as object ?? {}).join(",") || serialize(raw)}`);
      } catch (firstErr) {
        if ((firstErr as Error).name === "AbortError") throw firstErr;
        log(`← race-state FAILED: ${(firstErr as Error).message.slice(0, 120)}`);
        log(`→ fallback GET /race/${raceId}`);
        raw = await apiClient.getRace(raceId, ctrl.signal);
        log(`← /race keys=${Object.keys(raw as object ?? {}).join(",") || serialize(raw)}`);
      }
      const unwrapped = unwrapRaceState(raw);
      const u = unwrapped as Record<string, unknown>;
      log(`← unwrapped id=${u?.id} phase=${u?.phase} raceId=${u?.raceId} keys=${Object.keys(u ?? {}).join(",")}`);
      const mapped = toRace(unwrapped);
      log(`← toRace id=${mapped.id} status=${mapped.status} participants=${mapped.participants.length}`);
      setRace(mapped);
      setState("ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        log(`← ERROR ${(e as Error).message.slice(0, 150)}`);
        if (liveStateRef.current !== "ready") setState("error");
      }
    }
  }, [raceId, apiClient, log]); // `state` intentionally excluded — use liveStateRef instead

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    log(`race.status → ${race?.status ?? "null"}`);
    if (race?.status === "open" || race?.status === "resolving") {
      startPolling();
    } else if (race?.status === "resolved" || race?.status === "cancelled") {
      stopPolling();
    }
  }, [race?.status, startPolling, stopPolling, log]);

  useEffect(() => {
    if (!raceId) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    log(`mount raceId=${raceId} socketState=${socket.state} pusherKey=${process.env.NEXT_PUBLIC_GIGASOCKET_KEY ? "SET("+String(process.env.NEXT_PUBLIC_GIGASOCKET_KEY).slice(0,6)+"…)" : "EMPTY"}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchState();

    const unsub = socket.onStateChange((s) => {
      log(`socket → ${s}`);
      setSocketState(s);
      if (s === "connecting" || s === "reconnecting") {
        startPolling();
      } else if (s === "connected" && raceStatusRef.current !== "open") {
        stopPolling();
      }
    });

    const sub = socket.subscribeRace(raceId, {
      onTick: (raw) => {
        const r = raw as Record<string, unknown>;
        log(`onTick keys=${Object.keys(r ?? {}).join(",")} id=${r?.id} phase=${r?.phase} pos=${serialize(r?.positions ?? r?.leaderboard)}`);
        const updated = toRace(raw);
        log(`onTick→toRace id=${updated.id} status=${updated.status} n=${updated.participants.length}`);
        if (updated.id !== "unknown") {
          setRace(updated);
          setState("ready");
        } else {
          log(`onTick WARN: unknown race, ignoring`);
        }
      },
      onBroadcast: (raw) => {
        const r = raw as Record<string, unknown>;
        log(`onBroadcast keys=${Object.keys(r ?? {}).join(",")} id=${r?.id} phase=${r?.phase}`);
        const updated = toRace(raw);
        log(`onBroadcast→toRace id=${updated.id} status=${updated.status} n=${updated.participants.length}`);
        if (updated.id !== "unknown") {
          setRace(updated);
          setState("ready");
        } else {
          log(`onBroadcast WARN: unknown race, fallback fetchState`);
          void fetchState();
        }
      },
      onItem: addItem,
      onAnyEvent: (event, raw) => {
        const r = raw as Record<string, unknown>;
        log(`ANY event="${event}" id=${r?.id} phase=${r?.phase} keys=${Object.keys(r ?? {}).join(",")}`);
      },
    });

    return () => {
      log("unmount");
      unsub();
      sub.unsubscribe();
      stopPolling();
      abortRef.current?.abort();
    };
  }, [raceId, socket, fetchState, addItem, startPolling, stopPolling, log]);

  return { race, state, socketState, items, debugLog };
}
