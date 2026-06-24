import type { PetRacingClient } from "./PetRacingClient";

/** Scriptable test double for PetRacingClient — no live chain calls. */
export class FakePetRacingClient implements PetRacingClient {
  fee = 500_000_000_000_000n; // 0.0005 ETH default
  canRaceResult = true;
  cooldownEnd = 0;
  nftApproved = true;
  payouts: Record<string, { amount: bigint; claimed: boolean; raceAmount: bigint; jackpotAmount: bigint }> = {};
  joinResult: { hash: string } | Error = { hash: "0xfakejoin" };
  claimResult: { hash: string } | Error = { hash: "0xfakeclaim" };
  approveResult: { hash: string } | Error = { hash: "0xfakeapprove" };
  receiptStatus: "success" | "reverted" = "success";

  async getRaceJoinFee(_raceId: string, _playerAddress: string): Promise<bigint> {
    return this.fee;
  }

  async canPetRace(_petId: string, _ownerAddress: string): Promise<boolean> {
    return this.canRaceResult;
  }

  async getPetCooldownEnd(_petId: string): Promise<number> {
    return this.cooldownEnd;
  }

  async getPetPayout(
    raceId: string,
    petId: string,
  ): Promise<{ amount: bigint; claimed: boolean; raceAmount: bigint; jackpotAmount: bigint }> {
    return (
      this.payouts[`${raceId}:${petId}`] ?? {
        amount: 0n,
        claimed: true,
        raceAmount: 0n,
        jackpotAmount: 0n,
      }
    );
  }

  async isNftApproved(_ownerAddress: string): Promise<boolean> {
    return this.nftApproved;
  }

  async approveNft(): Promise<{ hash: string }> {
    if (this.approveResult instanceof Error) throw this.approveResult;
    this.nftApproved = true;
    return this.approveResult;
  }

  async joinRace(_input: { raceId: string; petId: string; feeWei: bigint }): Promise<{ hash: string }> {
    if (this.joinResult instanceof Error) throw this.joinResult;
    return this.joinResult;
  }

  async leaveRace(_input: { raceId: string; petId: string; account: string }): Promise<{ hash: string }> {
    return { hash: "0xfakeleave" };
  }

  async canLeaveRace(_input: { raceId: string; petId: string; account: string }): Promise<{ ok: boolean; reason?: string }> {
    return { ok: true };
  }

  async claimReward(_input: { raceId: string; petId: string }): Promise<{ hash: string }> {
    if (this.claimResult instanceof Error) throw this.claimResult;
    return this.claimResult;
  }

  async waitForReceipt(_hash: string): Promise<{ status: "success" | "reverted" }> {
    return { status: this.receiptStatus };
  }

  ownedPetIds: string[] = [];
  async getPetIdsByOwner(_ownerAddress: string): Promise<string[]> {
    return this.ownedPetIds;
  }
}
