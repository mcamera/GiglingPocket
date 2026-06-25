/** Write boundary for PetRacingSystem contract (F003 scope: joinRace + claimReward only). */
export interface PetRacingClient {
  /** Exact entry fee in wei for the given race and player address. Throws on read failure. */
  getRaceJoinFee(raceId: string, playerAddress: string): Promise<bigint>;

  /** Whether the given pet can currently race (not locked, not on cooldown, not in a race). */
  canPetRace(petId: string, ownerAddress: string): Promise<boolean>;

  /** Cooldown end timestamp in epoch-seconds (0 if not on cooldown). */
  getPetCooldownEnd(petId: string): Promise<number>;

  /** Payout info for a pet in a resolved race. `amount > 0 && !claimed` = pending claim. */
  getPetPayout(
    raceId: string,
    petId: string,
  ): Promise<{ amount: bigint; claimed: boolean; raceAmount: bigint; jackpotAmount: bigint }>;

  /** Whether PetRacingSystem is approved as NFT operator for the given owner address. */
  isNftApproved(ownerAddress: string): Promise<boolean>;

  /** Grant PetRacingSystem operator approval on GigaPetNFT (one-time, required before first join). */
  approveNft(): Promise<{ hash: string }>;

  /** Submit joinRace on Abstract (chainId 2741). hookData = "0x" for races with no hook.
   *  Runs simulateContract first — throws before opening the wallet popup if the tx would revert. */
  joinRace(input: {
    raceId: string;
    petId: string;
    feeWei: bigint;
    account: string;
    hookData?: `0x${string}`;
  }): Promise<{ hash: string }>;

  /** Leave an OPEN race (after leaveCooldownSecs). Refunds entry fee.
   *  Runs simulateContract first (needs `account`) — throws a decoded revert reason
   *  before opening the wallet popup if the tx would fail. */
  leaveRace(input: { raceId: string; petId: string; account: string }): Promise<{ hash: string }>;

  /** Read-only pre-check (no gas/signature): dry-runs leaveRace via simulateContract.
   *  Returns `{ ok: true }` if leaving is currently allowed, else `{ ok: false, reason }`
   *  with a human-readable decoded revert reason (e.g. leave cooldown not elapsed). */
  canLeaveRace(input: { raceId: string; petId: string; account: string }): Promise<{ ok: boolean; reason?: string }>;

  /** Submit claimReward for one resolved race + pet pair. */
  claimReward(input: { raceId: string; petId: string }): Promise<{ hash: string }>;

  /** Wait for a submitted tx to be confirmed or reverted. */
  waitForReceipt(hash: string): Promise<{ status: "success" | "reverted" }>;

  /** All token IDs owned by this address, direct on-chain query (ERC-721). */
  getPetIdsByOwner(ownerAddress: string): Promise<string[]>;
}
