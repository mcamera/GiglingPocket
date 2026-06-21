"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { RaceSocket } from "../lib/racing/RaceSocket";
import type { ConnectionState } from "../lib/racing/RaceSocket";
import type { AnimParticipant, ItemEvent, PreRaceState, Race, RaceAnimState, Rarity, TrackSegment } from "../lib/racing/types";
import { toItemEvent, toRace } from "../lib/racing/mappers";

type LiveRaceState = "loading" | "ready" | "error";

export interface DebugEntry { ts: string; msg: string }

// ── Race recorder (dev only) ──────────────────────────────────────────────────
// Records every REST response and socket event to recordings/race-{id}-{ts}.jsonl
// so races can be replayed without consuming daily race limits.

type RecordedEvent =
  | { type: "poll";             url: string;  data: unknown }
  | { type: "tick-fetch";       data: unknown }
  | { type: "socket-tick";      data: unknown }
  | { type: "socket-broadcast"; data: unknown }
  | { type: "socket-item";      data: unknown }
  | { type: "socket-any";       event: string; data: unknown }
  | { type: "socket-state";     state: string };

function makeRecorder(raceId: string) {
  if (process.env.NODE_ENV !== "development") return null;
  const session = `race-${raceId}-${Date.now()}`;
  let seq = 0;
  let dropped = 0;

  async function record(event: RecordedEvent) {
    seq++;
    const idx = String(seq).padStart(3, "0");
    const filename = `${idx}-${event.type}.json`;
    const data = { t: Date.now(), ...event };
    try {
      await fetch("/api/race-record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session, filename, data }),
      });
    } catch {
      dropped++;
      if (dropped <= 3) console.warn("[RaceRecorder] failed to write", filename);
    }
  }

  console.info(`[RaceRecorder] recording → recordings/${session}/`);
  return { record, session };
}
// ─────────────────────────────────────────────────────────────────────────────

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
  { recording = true }: { recording?: boolean } = {},
) {
  const [race, setRace] = useState<Race | null>(null);
  const [state, setState] = useState<LiveRaceState>("loading");
  const [socketState, setSocketState] = useState<ConnectionState>(socket.state);
  const [items, setItems] = useState<ItemEvent[]>([]);
  const [debugLog, setDebugLog] = useState<DebugEntry[]>([]);
  const [animState, setAnimState] = useState<RaceAnimState | null>(null);
  const [animFetching, setAnimFetching] = useState(false);
  const [preRaceState, setPreRaceState] = useState<PreRaceState | null>(null);
  const recorderRef = useRef(recording ? makeRecorder(raceId) : null);
  const abortRef = useRef<AbortController | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const seenItemIds = useRef<Set<string>>(new Set());
  // Refs so callbacks never close over stale state values
  const raceStatusRef = useRef<string | null>(null);
  const liveStateRef = useRef<LiveRaceState>("loading");
  // Tick animation refs
  const tickFetchedRef = useRef(false);
  const animIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animTickIdxRef = useRef(0);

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
      log(`GET /race/${raceId}`);
      const raw = await apiClient.getRace(raceId, ctrl.signal);
      void recorderRef.current?.record({ type: "poll", url: `/race/${raceId}`, data: raw });
      const unwrapped = unwrapRaceState(raw);
      const u = unwrapped as Record<string, unknown>;
      log(`← id=${u?.id} phase=${u?.phase} keys=${Object.keys(u ?? {}).join(",")}`);
      const mapped = toRace(unwrapped);
      log(`← toRace id=${mapped.id} status=${mapped.status} n=${mapped.participants.length}`);
      // Preserve race.result set by tick data if the new poll has no standings
      setRace((prev) => ({ ...mapped, result: mapped.result ?? prev?.result ?? null }));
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

  // Fetch tick data when race enters resolving and replay the animation client-side
  useEffect(() => {
    if (race?.status !== "resolving" && race?.status !== "resolved") return;
    if (tickFetchedRef.current) return;
    tickFetchedRef.current = true;

    // `alive` guards setState calls — only false on true unmount, not on status changes.
    // This lets the fetch + animation complete across resolving→resolved transitions.
    let alive = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    async function fetchAndAnimate() {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnimFetching(true);
      // Tracks whether we scheduled a retry — if so, animFetching stays true between retries
      let retryScheduled = false;
      try {
        log(`→ POST /tick raceId=${raceId} (race.status=${race?.status})`);
        const raw = await apiClient.getRaceTick(raceId);
        if (!alive) return;
        void recorderRef.current?.record({ type: "tick-fetch", data: raw });
        const outer = raw as Record<string, unknown>;
        const d = (outer.data ?? outer) as Record<string, unknown>;
        log(`← /tick d keys=${Object.keys(d).join(",")} finished=${d.finished}`);
        const raceResult = (d.raceResult ?? outer.raceResult) as Record<string, unknown> | undefined;
        if (!raceResult) {
          log(`← /tick: no raceResult`);
          return;
        }

        // Parse config + pets + segments first — available even when race hasn't started (0 ticks)
        const config = raceResult.config as Record<string, unknown>;
        const trackLengthM = Number(config?.trackLength ?? 500);
        const msPerTick = Number(config?.secondsPerTick ?? 0.1) * 1000;

        const rawPets = (raceResult.pets as unknown[]) ?? [];
        type RawPet = { id: number; color?: string; factionId: number; rarity: number; finishedAtTick: number | null; finalRank: number | null };
        const pets = rawPets as RawPet[];

        const rawSegments = (raceResult.segments as unknown[]) ?? [];
        const segments: TrackSegment[] = (rawSegments as Array<{ startM: number; endM: number; factionId: number }>).map(
          (s) => ({ startM: s.startM, endM: s.endM, factionId: s.factionId })
        );

        // Expose pet colors + track layout for the pre-race starting grid (even with 0 ticks)
        if (pets.length > 0 && alive) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setPreRaceState((prev) => prev ?? {
            pets: pets.map((p, slot) => ({ id: String(p.id), slot, color: p.color })),
            segments,
            trackLengthM,
          });
        }

        const rawTicks = (raceResult.ticks as unknown[]) ?? [];
        type RawFrame = { positions: number[]; ranks: number[]; speedMultipliers: number[] };
        const ticks = rawTicks as RawFrame[];

        // d.finished is the authoritative signal — hasTicks alone is not enough because the
        // server sends partial ticks mid-race (finished=false). Treating partial ticks as
        // "done" would start a short animation that ends before the real race finishes.
        const explicitFinished = d.finished ?? raceResult.completed ?? raceResult.finished;
        const finished = explicitFinished != null ? Boolean(explicitFinished) : ticks.length > 0;

        log(`← /tick: ${ticks.length} ticks, ${pets.length} pets, ${segments.length} segs, finished=${finished}`);

        if (!finished) {
          log(`← /tick: not finished, retry in 1s`);
          retryScheduled = true;
          retryTimer = setTimeout(() => {
            if (alive) { tickFetchedRef.current = false; void fetchAndAnimate(); }
          }, 1000);
          return;
        }

        if (ticks.length === 0 || pets.length === 0) return;

        // Build standings from tick data (REST poll returns empty finalRanking on phase 3)
        const RARITY_MAP: Record<number, Rarity> = { 0: "uncommon", 1: "uncommon", 2: "rare", 3: "epic", 4: "legendary", 5: "relic" };
        const tickFinalRanking = Array.isArray(d.finalRanking) && (d.finalRanking as unknown[]).length > 0
          ? (d.finalRanking as unknown[]).map(Number)
          : pets.filter((p) => p.finalRank != null).sort((a, b) => (a.finalRank ?? 0) - (b.finalRank ?? 0)).map((p) => p.id);
        if (tickFinalRanking.length > 0 && alive) {
          const petById = new Map(pets.map((p) => [p.id, p]));
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setRace((prev) => {
            if (!prev || prev.result) return prev;
            return {
              ...prev,
              result: {
                standings: tickFinalRanking.map((petId, idx) => {
                  const pet = petById.get(petId);
                  return {
                    rank: idx + 1,
                    gigling: {
                      id: String(petId),
                      name: `Gigling #${petId}`,
                      rarity: RARITY_MAP[pet?.rarity ?? 0] ?? ("uncommon" as Rarity),
                      faction: String(pet?.factionId ?? ""),
                    },
                  };
                }),
              },
            };
          });
        }

        function renderFrame(idx: number) {
          const frame = ticks[Math.min(idx, ticks.length - 1)];
          const isDone = idx >= ticks.length - 1;
          const participants: AnimParticipant[] = frame.positions.map((posM, slotIdx) => {
            const pet = pets[slotIdx];
            return {
              id: String(pet?.id ?? slotIdx),
              slot: slotIdx,
              positionM: posM,
              progress: Math.min(1, posM / trackLengthM),
              rank: frame.ranks[slotIdx] ?? slotIdx + 1,
              speedMultiplier: frame.speedMultipliers[slotIdx] ?? 1,
              finished: idx >= (pet?.finishedAtTick ?? Infinity),
              color: pet?.color,
            };
          });
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setAnimState({ participants, segments, trackLengthM, tick: idx, totalTicks: ticks.length, done: isDone });
        }

        renderFrame(0);
        animTickIdxRef.current = 0;

        if (animIntervalRef.current) clearInterval(animIntervalRef.current);
        animIntervalRef.current = setInterval(() => {
          animTickIdxRef.current += 1;
          renderFrame(animTickIdxRef.current);
          if (animTickIdxRef.current >= ticks.length - 1) {
            clearInterval(animIntervalRef.current!);
            animIntervalRef.current = null;
          }
        }, msPerTick);
      } catch (e) {
        if (alive) log(`← /tick ERROR: ${(e as Error).message.slice(0, 120)}`);
      } finally {
        // Keep animFetching=true while a retry is pending so the pre-race grid stays visible
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (alive && !retryScheduled) setAnimFetching(false);
      }
    }

    void fetchAndAnimate();
    return () => {
      // On status change (resolving→resolved), the animation interval is already running —
      // don't touch it. Only set alive=false so stale setState calls are suppressed.
      // On true unmount, the unmount effect below clears the interval.
      if (animIntervalRef.current) {
        // Animation already started — let it run, just stop being "alive" for new setState
        alive = false;
        if (retryTimer) clearTimeout(retryTimer);
      } else {
        // Animation not started yet — full reset so the next effect run can retry
        alive = false;
        if (retryTimer) clearTimeout(retryTimer);
        tickFetchedRef.current = false;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAnimFetching(false);
      }
    };
  }, [race?.status, raceId, apiClient, log]);

  // Cleanup animation interval on unmount
  useEffect(() => {
    return () => {
      if (animIntervalRef.current) clearInterval(animIntervalRef.current);
    };
  }, []);

  // When race resolves, enrich standings with real pet names via batch profile fetch
  const profileFetchedRef = useRef(false);
  useEffect(() => {
    if (race?.status !== "resolved" || !race.result || profileFetchedRef.current) return;
    const placeholderIds = race.result.standings
      .filter((s) => s.gigling.name.startsWith("Gigling #"))
      .map((s) => s.gigling.id);
    if (placeholderIds.length === 0) return;
    profileFetchedRef.current = true;
    let cancelled = false;
    apiClient.getPetProfiles(placeholderIds).then((raw) => {
      if (cancelled) return;
      const r = raw as Record<string, unknown> | null;
      const list = Array.isArray(raw) ? raw : ((r?.pets ?? r?.data ?? r?.profiles) as unknown[] | undefined);
      if (!Array.isArray(list)) return;
      const nameById = new Map<string, string>();
      for (const p of list) {
        const profile = p as Record<string, unknown>;
        const id = String(profile.id ?? profile.petId ?? profile.tokenId ?? "");
        const name = String(profile.name ?? profile.petName ?? "");
        if (id && name) nameById.set(id, name);
      }
      if (nameById.size === 0) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRace((prev) => {
        if (!prev?.result) return prev;
        return {
          ...prev,
          result: {
            standings: prev.result.standings.map((s) => ({
              ...s,
              gigling: nameById.has(s.gigling.id)
                ? { ...s.gigling, name: nameById.get(s.gigling.id)! }
                : s.gigling,
            })),
          },
        };
      });
    }).catch(() => { /* keep placeholder names */ });
    return () => { cancelled = true; };
  }, [race?.status, race?.result, apiClient]);

  useEffect(() => {
    if (!raceId) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    log(`mount raceId=${raceId} socketState=${socket.state} pusherKey=${process.env.NEXT_PUBLIC_GIGASOCKET_KEY ? "SET("+String(process.env.NEXT_PUBLIC_GIGASOCKET_KEY).slice(0,6)+"…)" : "EMPTY"}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchState();

    const rec = recorderRef.current;

    const unsub = socket.onStateChange((s) => {
      log(`socket → ${s}`);
      setSocketState(s);
      void rec?.record({ type: "socket-state", state: s });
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
        void rec?.record({ type: "socket-tick", data: raw });
        const updated = toRace(raw);
        log(`onTick→toRace id=${updated.id} status=${updated.status} n=${updated.participants.length}`);
        if (updated.id !== "unknown") {
          setRace((prev) => ({ ...updated, result: updated.result ?? prev?.result ?? null }));
          setState("ready");
        } else {
          log(`onTick WARN: unknown race, ignoring`);
        }
      },
      onBroadcast: (raw) => {
        const r = raw as Record<string, unknown>;
        log(`onBroadcast keys=${Object.keys(r ?? {}).join(",")} id=${r?.id} phase=${r?.phase}`);
        void rec?.record({ type: "socket-broadcast", data: raw });
        const updated = toRace(raw);
        log(`onBroadcast→toRace id=${updated.id} status=${updated.status} n=${updated.participants.length}`);
        if (updated.id !== "unknown") {
          setRace((prev) => ({ ...updated, result: updated.result ?? prev?.result ?? null }));
          setState("ready");
        } else {
          log(`onBroadcast WARN: unknown race, fallback fetchState`);
          void fetchState();
        }
      },
      onItem: (raw) => {
        void rec?.record({ type: "socket-item", data: raw });
        addItem(raw);
      },
      onAnyEvent: (event, raw) => {
        const r = raw as Record<string, unknown>;
        log(`ANY event="${event}" id=${r?.id} phase=${r?.phase} keys=${Object.keys(r ?? {}).join(",")}`);
        void rec?.record({ type: "socket-any", event, data: raw });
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

  return { race, state, socketState, items, debugLog, animState, animFetching, preRaceState };
}
