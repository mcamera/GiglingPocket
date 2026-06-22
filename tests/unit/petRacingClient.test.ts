import { describe, expect, it, beforeEach } from "vitest";
import { FakePetRacingClient } from "../../src/lib/chain/FakePetRacingClient";

describe("FakePetRacingClient", () => {
  let client: FakePetRacingClient;

  beforeEach(() => {
    client = new FakePetRacingClient();
  });

  it("returns configured fee from getRaceJoinFee", async () => {
    client.fee = 1_000_000_000_000_000n;
    const fee = await client.getRaceJoinFee("1", "0xowner");
    expect(fee).toBe(1_000_000_000_000_000n);
  });

  it("returns canRaceResult from canPetRace", async () => {
    client.canRaceResult = false;
    expect(await client.canPetRace("1", "0xowner")).toBe(false);
    client.canRaceResult = true;
    expect(await client.canPetRace("1", "0xowner")).toBe(true);
  });

  it("returns cooldownEnd from getPetCooldownEnd", async () => {
    client.cooldownEnd = 9999999;
    expect(await client.getPetCooldownEnd("1")).toBe(9999999);
  });

  it("returns default payout (claimed) for unknown pairs", async () => {
    const payout = await client.getPetPayout("1", "1");
    expect(payout.amount).toBe(0n);
    expect(payout.claimed).toBe(true);
  });

  it("returns configured payout for known pairs", async () => {
    client.payouts["1:1"] = {
      amount: 2_000_000_000_000_000n,
      claimed: false,
      raceAmount: 1_500_000_000_000_000n,
      jackpotAmount: 500_000_000_000_000n,
    };
    const payout = await client.getPetPayout("1", "1");
    expect(payout.amount).toBe(2_000_000_000_000_000n);
    expect(payout.claimed).toBe(false);
  });

  it("returns hash from joinRace", async () => {
    const result = await client.joinRace({ raceId: "1", petId: "1", feeWei: 500n });
    expect(result.hash).toBe("0xfakejoin");
  });

  it("throws configured error from joinRace", async () => {
    client.joinResult = new Error("insufficient funds");
    await expect(client.joinRace({ raceId: "1", petId: "1", feeWei: 500n })).rejects.toThrow(
      "insufficient funds",
    );
  });

  it("returns hash from claimReward", async () => {
    const result = await client.claimReward({ raceId: "1", petId: "1" });
    expect(result.hash).toBe("0xfakeclaim");
  });

  it("throws configured error from claimReward", async () => {
    client.claimResult = new Error("already claimed");
    await expect(client.claimReward({ raceId: "1", petId: "1" })).rejects.toThrow("already claimed");
  });

  it("returns configured receipt status", async () => {
    expect((await client.waitForReceipt("0xhash")).status).toBe("success");
    client.receiptStatus = "reverted";
    expect((await client.waitForReceipt("0xhash")).status).toBe("reverted");
  });
});
