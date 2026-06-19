import { describe, expect, it, beforeEach } from "vitest";
import { classifyEligibility, isEligible } from "../../src/lib/player/eligibility";
import { FakePetRacingClient } from "../../src/lib/chain/FakePetRacingClient";

describe("classifyEligibility", () => {
  let client: FakePetRacingClient;

  beforeEach(() => {
    client = new FakePetRacingClient();
  });

  it("returns eligible when canPetRace is true", async () => {
    client.canRaceResult = true;
    const status = await classifyEligibility("1", "0xowner", client);
    expect(status.kind).toBe("eligible");
  });

  it("returns cooldown when canPetRace false and cooldownEnd is in the future", async () => {
    client.canRaceResult = false;
    client.cooldownEnd = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    const status = await classifyEligibility("1", "0xowner", client);
    expect(status.kind).toBe("cooldown");
    expect((status as { kind: "cooldown"; until?: number }).until).toBeGreaterThan(Date.now());
  });

  it("returns locked when canPetRace false and cooldownEnd is 0 or in the past", async () => {
    client.canRaceResult = false;
    client.cooldownEnd = 0;
    const status = await classifyEligibility("1", "0xowner", client);
    expect(status.kind).toBe("locked");
  });

  it("returns locked when canPetRace false and cooldownEnd is in the past", async () => {
    client.canRaceResult = false;
    client.cooldownEnd = Math.floor(Date.now() / 1000) - 60; // 1 minute ago
    const status = await classifyEligibility("1", "0xowner", client);
    expect(status.kind).toBe("locked");
  });
});

describe("isEligible", () => {
  it("returns true for eligible status", () => {
    expect(isEligible({ kind: "eligible" })).toBe(true);
  });

  it("returns false for locked", () => {
    expect(isEligible({ kind: "locked" })).toBe(false);
  });

  it("returns false for cooldown", () => {
    expect(isEligible({ kind: "cooldown" })).toBe(false);
  });

  it("returns false for in-race", () => {
    expect(isEligible({ kind: "in-race" })).toBe(false);
  });
});
