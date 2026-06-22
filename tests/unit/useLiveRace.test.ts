import { describe, expect, it, afterEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useLiveRace } from "../../src/hooks/useLiveRace";
import type { RacingApiClient } from "../../src/lib/racing/RacingApiClient";
import type { RaceSocket } from "../../src/lib/racing/RaceSocket";

// ─────────────────────────────────────────────────────────────────────────────
// Regression tests for the live tick-streaming behaviour in useLiveRace.
//
// These pin behaviour that broke repeatedly in the past:
//   1. The poll loop is SELF-HEALING — a transient /tick failure must NOT kill
//      streaming; it keeps polling until the server reports finished.
//   2. The animation starts DURING resolving (as soon as ticks arrive), not only
//      after the race resolves.
//   3. The animation never RESTARTS FROM ZERO across the resolving→resolved
//      transition (once done, it stays done — no re-trigger).
//   4. During setup (0 ticks) the pre-race QUEUING grid is shown: animFetching
//      stays true and preRaceState is populated while animState is still null.
//
// They use real timers with a fast pollIntervalMs (50ms) so the self-rescheduling
// loop completes in milliseconds. Fake timers deadlock here because the loop and
// React 19's scheduler reschedule each other under advanceTimersByTimeAsync.
//
// ⚠️ Per the project constitution, do NOT weaken or delete these assertions to
//    make an unrelated change pass. If you are intentionally changing the
//    streaming behaviour, update them deliberately and flag it for review first.
// ─────────────────────────────────────────────────────────────────────────────

const RACE_ID = "123";
const FAST = { recording: false as const, pollIntervalMs: 50 };

/** A flat race-state poll (phase 2 = resolving, phase 3 = resolved). */
function racePoll(phase: number) {
  return { id: RACE_ID, raceId: RACE_ID, phase, racePets: [{ petId: 1 }, { petId: 2 }] };
}

/** A POST /tick response carrying `nTicks` frames; `finished` flips on the last batch.
 *  `raceBeginsAt` (epoch ms) lets a test simulate a live race already in progress. */
function tickResponse(nTicks: number, finished: boolean, raceBeginsAt?: number) {
  const pets = [
    { id: 1, color: "#f00", factionId: 0, rarity: 0, finishedAtTick: finished ? nTicks - 1 : null, finalRank: finished ? 1 : null },
    { id: 2, color: "#00f", factionId: 0, rarity: 0, finishedAtTick: finished ? nTicks - 1 : null, finalRank: finished ? 2 : null },
  ];
  const ticks = Array.from({ length: nTicks }, (_, i) => ({
    positions: [i * 5, i * 4.5],
    ranks: [1, 2],
    speedMultipliers: [1, 1],
  }));
  return {
    success: true,
    data: {
      raceId: RACE_ID,
      phase: finished ? 3 : 2,
      finished,
      ...(raceBeginsAt != null ? { raceBeginsAt } : {}),
      finalRanking: finished ? [1, 2] : [],
      raceResult: {
        config: { trackLength: 500, secondsPerTick: 0.01 }, // → msPerTick = 10 (fast anim)
        segments: [{ startM: 0, endM: 500, factionId: 1 }],
        pets,
        ticks,
      },
    },
  };
}

function makeApiClient(overrides: Partial<Record<keyof RacingApiClient, unknown>> = {}): RacingApiClient {
  return {
    listRaces: vi.fn().mockResolvedValue({ races: [] }),
    getRace: vi.fn().mockResolvedValue(racePoll(2)),
    getRaceState: vi.fn().mockResolvedValue({}),
    getRacesByAddress: vi.fn().mockResolvedValue({ races: [] }),
    getPetStatsBatch: vi.fn().mockResolvedValue({ pets: [] }),
    getPetProfiles: vi.fn().mockResolvedValue({ pets: [] }),
    getGiglingStats: vi.fn().mockResolvedValue({}),
    getEloLeaderboard: vi.fn().mockResolvedValue({ rankings: [] }),
    getRaceTick: vi.fn().mockResolvedValue(tickResponse(0, false)),
    getRaceItems: vi.fn().mockResolvedValue({ items: [] }),
    ...overrides,
  } as unknown as RacingApiClient;
}

function makeSocket(): RaceSocket {
  return {
    state: "connected",
    onStateChange: () => () => {},
    subscribeRace: () => ({ unsubscribe: () => {} }),
    subscribeLobby: () => ({ unsubscribe: () => {} }),
  } as unknown as RaceSocket;
}

const sleep = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useLiveRace tick streaming", () => {
  it("self-heals: a transient /tick error does not kill streaming", async () => {
    // 1st call throws, then growing batches → finished. The loop must survive the
    // error and keep polling until the final batch arrives.
    const getRaceTick = vi
      .fn()
      .mockRejectedValueOnce(new Error("network blip"))
      .mockResolvedValueOnce(tickResponse(3, false))
      .mockResolvedValueOnce(tickResponse(6, true))
      .mockResolvedValue(tickResponse(6, true));

    const api = makeApiClient({ getRaceTick });
    const socket = makeSocket();
    const { result, unmount } = renderHook(() => useLiveRace(RACE_ID, api, socket, FAST));

    await waitFor(() => expect(result.current.animState?.done).toBe(true), { timeout: 4000 });

    // The error did NOT stop the loop: it kept polling past the failed first call.
    expect(getRaceTick.mock.calls.length).toBeGreaterThanOrEqual(3);
    // And the full race animated to completion.
    expect(result.current.animState?.totalTicks).toBe(6);

    unmount();
  });

  it("starts animating during resolving, before the race resolves", async () => {
    // getRace stays at phase 2 (resolving); ticks are available but not finished.
    const getRaceTick = vi.fn().mockResolvedValue(tickResponse(5, false));
    const api = makeApiClient({ getRace: vi.fn().mockResolvedValue(racePoll(2)), getRaceTick });

    const socket = makeSocket();
    const { result, unmount } = renderHook(() => useLiveRace(RACE_ID, api, socket, FAST));

    await waitFor(() => expect(result.current.animState).not.toBeNull(), { timeout: 4000 });

    // Race is still resolving (never resolved) yet animation is running.
    expect(result.current.race?.status).toBe("resolving");
    expect(result.current.animState!.totalTicks).toBe(5);

    unmount();
  });

  it("never restarts the animation from zero across resolving→resolved", async () => {
    // getRace transitions phase 2 → 3 partway through. Ticks grow 4 → 8(finished).
    const getRace = vi
      .fn()
      .mockResolvedValueOnce(racePoll(2))
      .mockResolvedValueOnce(racePoll(2))
      .mockResolvedValue(racePoll(3)); // later polls report resolved
    const getRaceTick = vi
      .fn()
      .mockResolvedValueOnce(tickResponse(4, false))
      .mockResolvedValue(tickResponse(8, true));

    const api = makeApiClient({ getRace, getRaceTick });
    const socket = makeSocket();
    const { result, unmount } = renderHook(() => useLiveRace(RACE_ID, api, socket, FAST));

    await waitFor(() => expect(result.current.animState?.done).toBe(true), { timeout: 4000 });
    expect(result.current.animState?.totalTicks).toBe(8);
    const tickAtDone = result.current.animState!.tick;

    // Let the resolving→resolved transition fully settle and several more state
    // polls fire. A restart would flip done→false and reset the frame index.
    await sleep(300);
    expect(result.current.animState?.done).toBe(true);
    expect(result.current.animState!.tick).toBeGreaterThanOrEqual(tickAtDone);
    expect(result.current.animFetching).toBe(false);

    unmount();
  });

  it("shows the pre-race QUEUING grid during setup (0 ticks)", async () => {
    // Setup phase: resolving with raceResult (pets/segments) but zero ticks yet.
    const getRaceTick = vi.fn().mockResolvedValue(tickResponse(0, false));
    const api = makeApiClient({ getRace: vi.fn().mockResolvedValue(racePoll(2)), getRaceTick });

    const socket = makeSocket();
    const { result, unmount } = renderHook(() => useLiveRace(RACE_ID, api, socket, FAST));

    // Pre-race grid is driven by preRaceState + animFetching while animState is null.
    await waitFor(() => expect(result.current.preRaceState).not.toBeNull(), { timeout: 4000 });
    expect(result.current.animFetching).toBe(true);
    expect(result.current.preRaceState!.pets).toHaveLength(2);
    expect(result.current.animState).toBeNull();

    unmount();
  });

  it("tunes a live in-progress race in at its real-time position, not tick 0", async () => {
    // Live race (not finished) that began long ago → the animation should jump to
    // the real-time (clamped-to-end) position instead of replaying from the start.
    const getRaceTick = vi.fn().mockResolvedValue(tickResponse(20, false, Date.now() - 100_000));
    const api = makeApiClient({ getRace: vi.fn().mockResolvedValue(racePoll(2)), getRaceTick });

    const socket = makeSocket();
    const { result, unmount } = renderHook(() => useLiveRace(RACE_ID, api, socket, FAST));

    await waitFor(() => expect(result.current.animState).not.toBeNull(), { timeout: 4000 });
    // Started far from tick 0 (caught up to the live position).
    expect(result.current.animState!.tick).toBeGreaterThan(10);

    unmount();
  });

  it("replays a finished race from the start even with an old raceBeginsAt", async () => {
    // A resolved race (finished) opened as a replay must play from the beginning,
    // not snap to the finished end. 60 ticks × 10ms ≈ 600ms of playback, so when
    // animState first appears it is still mid-run (done=false). A wrongly applied
    // live catch-up would land on the last frame with done=true immediately.
    const getRaceTick = vi.fn().mockResolvedValue(tickResponse(60, true, Date.now() - 100_000));
    const api = makeApiClient({ getRace: vi.fn().mockResolvedValue(racePoll(3)), getRaceTick });

    const socket = makeSocket();
    const { result, unmount } = renderHook(() => useLiveRace(RACE_ID, api, socket, FAST));

    await waitFor(() => expect(result.current.animState).not.toBeNull(), { timeout: 4000 });
    expect(result.current.animState!.done).toBe(false);

    unmount();
  });
});
