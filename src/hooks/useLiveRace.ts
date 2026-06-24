"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { RaceSocket } from "../lib/racing/RaceSocket";
import type { ConnectionState } from "../lib/racing/RaceSocket";
import type { AnimParticipant, GiglingSummary, ItemEvent, PreRaceState, Race, RaceAnimState, Rarity, TrackSegment } from "../lib/racing/types";
import { toGiglingSummary, toItemEvent, toRace } from "../lib/racing/mappers";
import { factionName } from "../lib/racing/faction";
import { finishSecondsFor, gapToWinnerSeconds } from "../lib/racing/standingsTiming";

type LiveRaceState = "loading" | "ready" | "error";

export interface DebugEntry { ts: string; msg: string }

// ── Race recorder (dev only, OFF by default) ──────────────────────────────────
// Records every REST response and socket event to recordings/race-{id}-{ts}/
// so races can be replayed at /dev/replay without consuming daily race limits.
//
// HOW TO ENABLE: recording is disabled by default. To turn it on, add this to
// `.env.local` (dev only — it never records in production):
//
//     NEXT_PUBLIC_RACE_RECORDING=1
//
// Then restart `npm run dev`, watch a race, and replay it at /dev/replay.
// Leave it unset (or 0) for normal use so live races don't write files.
const RACE_RECORDING_ENABLED =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_RACE_RECORDING === "1";

type RecordedEvent =
  | { type: "poll";             url: string;  data: unknown }
  | { type: "tick-fetch";       data: unknown }
  | { type: "socket-tick";      data: unknown }
  | { type: "socket-broadcast"; data: unknown }
  | { type: "socket-item";      data: unknown }
  | { type: "socket-any";       event: string; data: unknown }
  | { type: "socket-state";     state: string };

function makeRecorder(raceId: string) {
  if (!RACE_RECORDING_ENABLED) return null;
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
// Frozen "LOADING REPLAY" intro before a replay starts playing from tick 0.
const REPLAY_INTRO_MS = 2_000;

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
  { recording = true, pollIntervalMs = POLL_INTERVAL_MS }: { recording?: boolean; pollIntervalMs?: number } = {},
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
  const animIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animTickIdxRef = useRef(0);
  const mountedRef = useRef(true);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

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
      // Merge REST standings with any tick-derived timing already in state.
      // REST standings have real gigling names; tick data has finishSeconds/gap.
      // When both exist, keep REST fields but inject timing from prev standings.
      setRace((prev) => {
        const result = (() => {
          if (!mapped.result) return prev?.result ?? null;
          if (!prev?.result) return mapped.result;
          const timingById = new Map(
            prev.result.standings
              .filter((s) => s.finishSeconds != null)
              .map((s) => [s.gigling.id, { finishSeconds: s.finishSeconds, gapToWinnerSeconds: s.gapToWinnerSeconds }]),
          );
          if (timingById.size === 0) return mapped.result;
          return {
            standings: mapped.result.standings.map((s) => ({
              ...s,
              ...(timingById.get(s.gigling.id) ?? {}),
            })),
          };
        })();
        return { ...mapped, result };
      });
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
    pollRef.current = setInterval(fetchState, pollIntervalMs);
  }, [fetchState, pollIntervalMs]);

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

  // Reset animation state when raceId changes so a reused (non-remounted) screen
  // starts fresh. The streaming effect below re-runs on raceId change too.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnimState(null);
    setPreRaceState(null);
    setAnimFetching(false);
  }, [raceId]);

  // Stream tick data while the race resolves and replay client-side in real time.
  // The server delivers ticks in growing batches (e.g. 50→100→…→N), all with
  // finished=false until the final batch. We start animating with the first batch
  // and extend the buffer as new batches arrive, so the animation runs concurrently
  // with the offchain resolver.
  //
  // `shouldStream` flips false→true exactly once (resolving AND resolved both qualify)
  // and then stays true, so this effect runs once per race and is NOT torn down on the
  // resolving→resolved transition — eliminating the old restart-from-zero bug.
  //
  // The poll loop is SELF-HEALING: it reschedules itself in `finally` after every
  // attempt (success, empty, or error) until the server reports finished or the
  // component unmounts. A single transient /tick failure can no longer kill streaming.
  const shouldStream = race?.status === "resolving" || race?.status === "resolved";
  useEffect(() => {
    if (!shouldStream) return;

    let alive = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let replayIntroTimer: ReturnType<typeof setTimeout> | null = null;
    // Tick re-poll cadence. Default ~1s for live; faster when a small pollIntervalMs
    // is supplied (replay / tests) so streaming keeps up without hammering.
    const pollMs = pollIntervalMs < POLL_INTERVAL_MS ? Math.max(50, pollIntervalMs) : 1000;

    // Shared mutable state for the streaming loop (local to this effect instance)
    type RawPet = { id: number; color?: string; factionId: number; rarity: number; finishedAtTick: number | null; finalRank: number | null };
    type RawFrame = { positions: number[]; ranks: number[]; speedMultipliers: number[] };
    let pets: RawPet[] = [];
    let segments: TrackSegment[] = [];
    let trackLengthM = 500;
    let msPerTick = 100;
    let ticksBuffer: RawFrame[] = [];
    let fetchDone = false;
    let animStarted = false;
    let raceBeginsAtMs = 0; // epoch ms the race started running (from /tick); 0 = unknown

    // Renders a single animation frame from the current buffer
    function renderFrame(idx: number) {
      if (!alive) return;
      const safeIdx = Math.min(idx, ticksBuffer.length - 1);
      const frame = ticksBuffer[safeIdx];
      if (!frame) return;
      const isDone = fetchDone && safeIdx >= ticksBuffer.length - 1;
      const currentPets = pets;
      const currentSegments = segments;
      const currentTrackLength = trackLengthM;
      const participants: AnimParticipant[] = frame.positions.map((posM, slotIdx) => {
        const pet = currentPets[slotIdx];
        return {
          id: String(pet?.id ?? slotIdx),
          slot: slotIdx,
          positionM: posM,
          progress: Math.min(1, posM / currentTrackLength),
          rank: frame.ranks[slotIdx] ?? slotIdx + 1,
          speedMultiplier: frame.speedMultipliers[slotIdx] ?? 1,
          finished: idx >= (pet?.finishedAtTick ?? Infinity),
          color: pet?.color,
          factionId: pet?.factionId,
        };
      });
      setAnimState({ participants, segments: currentSegments, trackLengthM: currentTrackLength, tick: safeIdx, totalTicks: ticksBuffer.length, done: isDone });
    }

    // Starts the animation interval — called once when first ticks arrive.
    // For a LIVE race (not a finished replay), jump straight to the real-time
    // position so spectators tuning in mid-race see it where it actually is,
    // rather than replaying from the start. Replays (first batch already
    // finished) play from tick 0.
    function startAnimLoop() {
      animStarted = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnimFetching(false);
      let startIdx = 0;
      if (!fetchDone && raceBeginsAtMs > 0) {
        const liveTick = Math.floor((Date.now() - raceBeginsAtMs) / msPerTick);
        startIdx = Math.max(0, Math.min(liveTick, ticksBuffer.length - 1));
      }
      animTickIdxRef.current = startIdx;
      renderFrame(startIdx);

      if (animIntervalRef.current) clearInterval(animIntervalRef.current);
      animIntervalRef.current = setInterval(() => {
        if (pausedRef.current) return; // replay pause — hold the current frame
        const nextIdx = animTickIdxRef.current + 1;
        if (nextIdx < ticksBuffer.length) {
          // More ticks available — advance
          animTickIdxRef.current = nextIdx;
          renderFrame(nextIdx);
        } else if (fetchDone) {
          // Buffer exhausted and server finished — render last frame and stop
          renderFrame(ticksBuffer.length - 1);
          clearInterval(animIntervalRef.current!);
          animIntervalRef.current = null;
        }
        // else: buffer exhausted but more ticks incoming — stay on last frame
      }, msPerTick);
    }

    // Fetches the latest tick batch and extends the buffer. Reschedules itself in
    // `finally` until the server reports finished or the effect is torn down.
    async function poll() {
      if (!alive) return;
      try {
        log(`→ POST /tick raceId=${raceId}`);
        const raw = await apiClient.getRaceTick(raceId);
        if (!alive || !mountedRef.current) return;
        const outer = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        const d = (outer.data ?? outer) as Record<string, unknown>;
        const raceResult = (d.raceResult ?? outer.raceResult) as Record<string, unknown> | undefined;
        if (!raceResult) { log(`← /tick: no raceResult yet — keep polling`); return; }

        void recorderRef.current?.record({ type: "tick-fetch", data: raw });

        // Config, pets and segments are available from the first response (even 0 ticks)
        const config = raceResult.config as Record<string, unknown>;
        trackLengthM = Number(config?.trackLength ?? 500);
        msPerTick = Number(config?.secondsPerTick ?? 0.1) * 1000;
        // Epoch ms the race began running — used to start a live race at its
        // real-time position rather than from tick 0.
        if (typeof d.raceBeginsAt === "number") raceBeginsAtMs = d.raceBeginsAt;

        const rawPets = ((raceResult.pets as unknown[]) ?? []) as RawPet[];
        if (rawPets.length > 0) {
          pets = rawPets;
          segments = ((raceResult.segments as unknown[]) ?? []).map(
            (s) => { const seg = s as { startM: number; endM: number; factionId: number }; return { startM: seg.startM, endM: seg.endM, factionId: seg.factionId }; }
          );
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setPreRaceState((prev) => prev ?? {
            pets: pets.map((p, slot) => ({ id: String(p.id), slot, color: p.color })),
            segments,
            trackLengthM,
          });
        }

        // Extend the buffer if this batch has more ticks than what we already have
        const newTicks = ((raceResult.ticks as unknown[]) ?? []) as RawFrame[];
        if (newTicks.length > ticksBuffer.length) {
          ticksBuffer = newTicks;
          log(`← /tick: buffer ${ticksBuffer.length} ticks`);
        }

        const explicitFinished = d.finished ?? raceResult.completed ?? raceResult.finished;
        const isFinished = Boolean(explicitFinished);

        if (isFinished && !fetchDone) {
          fetchDone = true;
          log(`← /tick: finished — ${ticksBuffer.length} total ticks`);
          // Build standings (REST poll returns empty finalRanking on phase 3)
          const RARITY_MAP: Record<number, Rarity> = { 0: "uncommon", 1: "uncommon", 2: "rare", 3: "epic", 4: "legendary", 5: "relic" };
          const finalRanking = Array.isArray(d.finalRanking) && (d.finalRanking as unknown[]).length > 0
            ? (d.finalRanking as unknown[]).map(Number)
            : pets.filter((p) => p.finalRank != null).sort((a, b) => (a.finalRank ?? 0) - (b.finalRank ?? 0)).map((p) => p.id);
          if (finalRanking.length > 0 && alive) {
            const petById = new Map(pets.map((p) => [p.id, p]));
            const secondsPerTick = msPerTick / 1000;
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setRace((prev) => {
              if (!prev) return prev;
              // Build timing from tick data (finishedAtTick × secondsPerTick).
              // When REST already set standings, merge timing into them instead of
              // replacing, so real gigling names from the API are preserved.
              const timingByPetId = new Map(
                finalRanking.map((petId, idx) => {
                  const pet = petById.get(petId);
                  const fs = finishSecondsFor(pet?.finishedAtTick ?? null, secondsPerTick);
                  return [String(petId), { rank: idx + 1, finishSeconds: fs }];
                }),
              );
              const winnerSeconds = timingByPetId.get(String(finalRanking[0]))?.finishSeconds;

              if (prev.result) {
                // Enrich existing REST standings with tick-derived timing.
                return {
                  ...prev,
                  result: {
                    standings: prev.result.standings.map((s) => ({
                      ...s,
                      finishSeconds: timingByPetId.get(s.gigling.id)?.finishSeconds,
                      gapToWinnerSeconds: gapToWinnerSeconds(
                        timingByPetId.get(s.gigling.id)?.finishSeconds,
                        winnerSeconds,
                      ),
                    })),
                  },
                };
              }

              const standings = finalRanking.map((petId, idx) => {
                const pet = petById.get(petId);
                const fs = finishSecondsFor(pet?.finishedAtTick ?? null, secondsPerTick);
                return {
                  rank: idx + 1,
                  gigling: {
                    id: String(petId),
                    name: `Gigling #${petId}`,
                    rarity: RARITY_MAP[pet?.rarity ?? 0] ?? ("uncommon" as Rarity),
                    faction: factionName(pet?.factionId),
                  },
                  finishSeconds: fs,
                };
              });
              return {
                ...prev,
                result: {
                  standings: standings.map((s) => ({
                    ...s,
                    gapToWinnerSeconds: gapToWinnerSeconds(s.finishSeconds, winnerSeconds),
                  })),
                },
              };
            });
          }
        }

        // Start the animation loop as soon as the first ticks arrive. For a replay
        // (already finished on the first batch) hold a brief frozen "LOADING REPLAY"
        // intro, then start playback from tick 0 so nothing is skipped.
        if (ticksBuffer.length > 0 && !animStarted) {
          animStarted = true; // guard against re-entry while the intro timer is pending
          if (fetchDone) {
            replayIntroTimer = setTimeout(() => {
              if (alive && mountedRef.current) startAnimLoop();
            }, REPLAY_INTRO_MS);
          } else {
            startAnimLoop();
          }
        }
      } catch (e) {
        if (alive) log(`← /tick ERROR: ${(e as Error).message.slice(0, 120)}`);
      } finally {
        // Self-healing: keep polling until the server finishes or we're torn down.
        if (alive && mountedRef.current && !fetchDone) {
          retryTimer = setTimeout(poll, pollMs);
        }
      }
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnimFetching(true);
    void poll();

    // Background tabs throttle/suspend timers, which previously stalled streaming for
    // the whole race. On refocus, cancel any (throttled) pending poll and fetch now.
    const onVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible" && alive && !fetchDone) {
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
        void poll();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      if (retryTimer) clearTimeout(retryTimer);
      if (replayIntroTimer) clearTimeout(replayIntroTimer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
      if (animIntervalRef.current) { clearInterval(animIntervalRef.current); animIntervalRef.current = null; }
    };
  }, [shouldStream, raceId, apiClient, log, pollIntervalMs]);

  // Cleanup animation interval on unmount. Reset mountedRef on every mount (body),
  // because React Strict Mode (dev) runs cleanup+remount synchronously, leaving
  // mountedRef.current=false before any async fetchAndUpdate can complete.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (animIntervalRef.current) clearInterval(animIntervalRef.current);
    };
  }, []);

  // When race resolves, enrich standings with real pet names via batch profile fetch
  const profileFetchedRef = useRef(false);
  useEffect(() => {
    if (race?.status !== "resolved" || !race.result || profileFetchedRef.current) return;
    // Standings built from the poll's finalRanking carry placeholder name/rarity and
    // an empty faction. Enrich from full profiles (name, rarity, faction).
    const idsToEnrich = race.result.standings
      .filter((s) => s.gigling.name.startsWith("Gigling #") || !s.gigling.faction)
      .map((s) => s.gigling.id);
    if (idsToEnrich.length === 0) return;
    profileFetchedRef.current = true;
    let cancelled = false;
    apiClient.getPetProfiles(idsToEnrich).then((raw) => {
      if (cancelled) return;
      const r = raw as Record<string, unknown> | null;
      const list = Array.isArray(raw) ? raw : ((r?.pets ?? r?.data ?? r?.profiles) as unknown[] | undefined);
      if (!Array.isArray(list)) return;
      const byId = new Map<string, GiglingSummary>();
      for (const p of list) {
        const summary = toGiglingSummary(p);
        if (summary.id && summary.id !== "unknown") byId.set(summary.id, summary);
      }
      if (byId.size === 0) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRace((prev) => {
        if (!prev?.result) return prev;
        return {
          ...prev,
          result: {
            standings: prev.result.standings.map((s) => {
              const e = byId.get(s.gigling.id);
              if (!e) return s;
              return {
                ...s,
                gigling: {
                  ...s.gigling,
                  name: e.name,
                  rarity: e.rarity,
                  faction: e.faction,
                  ownerAddress: e.ownerAddress ?? s.gigling.ownerAddress,
                },
              };
            }),
          },
        };
      });
    }).catch(() => { /* keep placeholders */ });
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

  return { race, state, socketState, items, debugLog, animState, animFetching, preRaceState, paused, togglePause };
}
