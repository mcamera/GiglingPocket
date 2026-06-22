import { describe, expect, it, beforeEach, vi } from "vitest";
import { aggregateClaims } from "../../src/lib/player/claims";
import { FakePetRacingClient } from "../../src/lib/chain/FakePetRacingClient";
import type { RacingApiClient } from "../../src/lib/racing/RacingApiClient";

function makeApiClient(races: unknown[]): RacingApiClient {
  return {
    listRaces: vi.fn(),
    getRace: vi.fn(),
    getRaceState: vi.fn(),
    getRacesByAddress: vi.fn().mockResolvedValue(races),
    getPetStatsBatch: vi.fn(),
    getGiglingStats: vi.fn(),
    getEloLeaderboard: vi.fn(),
  } as unknown as RacingApiClient;
}

const OWNER = "0xPlayerAddress";

function resolvedRace(raceId: string, petId: string, owner = OWNER) {
  return {
    id: raceId,
    phase: 3, // resolved
    participants: [
      { petId, owner },
    ],
  };
}

describe("aggregateClaims", () => {
  let client: FakePetRacingClient;

  beforeEach(() => {
    client = new FakePetRacingClient();
  });

  it("returns empty array when no races", async () => {
    const api = makeApiClient([]);
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(0);
  });

  it("returns empty array when no unclaimed payouts", async () => {
    const api = makeApiClient([resolvedRace("1", "10")]);
    // Default payout has amount=0n, claimed=true
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(0);
  });

  it("returns pending claim when payout has amount > 0 and !claimed", async () => {
    client.payouts["1:10"] = {
      amount: 2_000_000_000_000_000n,
      claimed: false,
      raceAmount: 2_000_000_000_000_000n,
      jackpotAmount: 0n,
    };
    const api = makeApiClient([resolvedRace("1", "10")]);
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(1);
    expect(claims[0].raceId).toBe("1");
    expect(claims[0].giglingId).toBe("10");
    expect(claims[0].amountWei).toBe(2_000_000_000_000_000n);
  });

  it("skips races that are not phase 3 (resolved)", async () => {
    const api = makeApiClient([{ id: "1", phase: 1, participants: [{ petId: "10", owner: OWNER }] }]);
    client.payouts["1:10"] = {
      amount: 1_000_000_000_000_000n,
      claimed: false,
      raceAmount: 1_000_000_000_000_000n,
      jackpotAmount: 0n,
    };
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(0);
  });

  it("skips participants whose owner address does not match", async () => {
    const api = makeApiClient([resolvedRace("1", "10", "0xOtherOwner")]);
    client.payouts["1:10"] = {
      amount: 1_000_000_000_000_000n,
      claimed: false,
      raceAmount: 1_000_000_000_000_000n,
      jackpotAmount: 0n,
    };
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(0);
  });

  it("skips already-claimed payouts", async () => {
    client.payouts["1:10"] = {
      amount: 1_000_000_000_000_000n,
      claimed: true,
      raceAmount: 1_000_000_000_000_000n,
      jackpotAmount: 0n,
    };
    const api = makeApiClient([resolvedRace("1", "10")]);
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(0);
  });

  it("deduplicates the same race+pet pair", async () => {
    client.payouts["1:10"] = {
      amount: 500_000_000_000_000n,
      claimed: false,
      raceAmount: 500_000_000_000_000n,
      jackpotAmount: 0n,
    };
    const api = makeApiClient([
      resolvedRace("1", "10"),
      resolvedRace("1", "10"), // duplicate
    ]);
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(1);
  });

  it("aggregates multiple claims across races", async () => {
    client.payouts["1:10"] = {
      amount: 1_000_000_000_000_000n,
      claimed: false,
      raceAmount: 1_000_000_000_000_000n,
      jackpotAmount: 0n,
    };
    client.payouts["2:20"] = {
      amount: 2_000_000_000_000_000n,
      claimed: false,
      raceAmount: 2_000_000_000_000_000n,
      jackpotAmount: 0n,
    };
    const api = makeApiClient([
      resolvedRace("1", "10"),
      resolvedRace("2", "20"),
    ]);
    const claims = await aggregateClaims(OWNER, client, api);
    expect(claims).toHaveLength(2);
  });
});
