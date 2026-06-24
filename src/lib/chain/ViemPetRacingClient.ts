import type { AbiEvent, PublicClient } from "viem";
import type { AbstractClient } from "@abstract-foundation/agw-client";
import type { PetRacingClient } from "./PetRacingClient";
import { PET_RACING_ABI, GIGA_PET_NFT_ABI } from "./abi";
import { PET_RACING_ADDRESS, GIGA_PET_NFT_ADDRESS } from "./constants";

// Human-readable labels for PetRacingSystem custom errors (RaceTypes.sol)
const CUSTOM_ERROR_LABELS: Record<string, string> = {
  RaceFull:        "Race is already full",
  WrongEntryFee:   "Entry fee mismatch — please retry",
  PetLocked:       "Gigling is locked",
  JoinNotAllowed:  "Not eligible for this race",
  PetAlreadyInRace:"Gigling is already in this race",
  PetNotHatched:   "Gigling has not hatched yet",
  NotPetOwner:     "You don't own this Gigling",
  RaceNotOpen:     "Race is no longer open",
  PetOnCooldown:   "Gigling is on cooldown",
  PetNotInRace:    "Gigling is not in this race",
  LeaveCooldownActive: "Can't leave yet — wait for the leave cooldown",
  LeaveNotAllowed: "Leaving is not allowed for this race",
};

function extractRevertError(err: unknown): Error {
  if (!(err instanceof Error)) return new Error("Transaction would fail — check race eligibility");
  const msg = err.message;
  // viem decodes custom errors as e.g. "ContractFunctionExecutionError: ...errorName: RaceFull..."
  for (const [name, label] of Object.entries(CUSTOM_ERROR_LABELS)) {
    if (msg.includes(name)) return new Error(label);
  }
  // Fallback: extract innermost revert reason string
  const match = msg.match(/reverted with the following reason:\s*(.+)/i)
    ?? msg.match(/reason:\s*(.+)/i);
  return new Error(match ? match[1].trim() : "Transaction would fail — check race eligibility");
}

type PetPayoutResult = {
  amount: bigint;
  claimed: boolean;
  raceAmount: bigint;
  jackpotAmount: bigint;
};

/** Live implementation backed by viem public client (reads) + AGW abstract client (writes). */
export class ViemPetRacingClient implements PetRacingClient {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly abstractClient: AbstractClient,
  ) {}

  async getRaceJoinFee(raceId: string, playerAddress: string): Promise<bigint> {
    return this.publicClient.readContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "getRaceJoinFee",
      args: [BigInt(raceId), playerAddress as `0x${string}`],
    }) as Promise<bigint>;
  }

  async canPetRace(petId: string, ownerAddress: string): Promise<boolean> {
    return this.publicClient.readContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "canPetRace",
      args: [BigInt(petId), ownerAddress as `0x${string}`],
    }) as Promise<boolean>;
  }

  async getPetCooldownEnd(petId: string): Promise<number> {
    const result = await this.publicClient.readContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "getPetCooldownEnd",
      args: [BigInt(petId)],
    }) as bigint;
    return Number(result);
  }

  async getPetPayout(raceId: string, petId: string): Promise<PetPayoutResult> {
    const result = await this.publicClient.readContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "getPetPayout",
      args: [BigInt(raceId), BigInt(petId)],
    }) as readonly [bigint, boolean, bigint, bigint];
    return {
      amount: result[0],
      claimed: result[1],
      raceAmount: result[2],
      jackpotAmount: result[3],
    };
  }

  async isNftApproved(ownerAddress: string): Promise<boolean> {
    return this.publicClient.readContract({
      address: GIGA_PET_NFT_ADDRESS,
      abi: GIGA_PET_NFT_ABI,
      functionName: "isApprovedForAll",
      args: [ownerAddress as `0x${string}`, PET_RACING_ADDRESS],
    }) as Promise<boolean>;
  }

  async approveNft(): Promise<{ hash: string }> {
    const hash = await this.abstractClient.writeContract({
      address: GIGA_PET_NFT_ADDRESS,
      abi: GIGA_PET_NFT_ABI,
      functionName: "setApprovalForAll",
      args: [PET_RACING_ADDRESS, true],
    });
    return { hash };
  }

  async joinRace(input: {
    raceId: string;
    petId: string;
    feeWei: bigint;
    account: string;
    hookData?: `0x${string}`;
  }): Promise<{ hash: string }> {
    const args = [BigInt(input.raceId), BigInt(input.petId), input.hookData ?? "0x"] as const;
    const callValue = input.feeWei > 0n ? { value: input.feeWei } : {};

    // Simulate before opening the wallet popup — surfaces revert reasons early
    try {
      await this.publicClient.simulateContract({
        address: PET_RACING_ADDRESS,
        abi: PET_RACING_ABI,
        functionName: "joinRace",
        args,
        account: input.account as `0x${string}`,
        ...callValue,
      });
    } catch (simErr) {
      throw extractRevertError(simErr);
    }

    const hash = await this.abstractClient.writeContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "joinRace",
      args,
      // AGW fails with value: 0n — omit the field entirely for free races
      ...callValue,
    });
    return { hash };
  }

  async leaveRace(input: { raceId: string; petId: string; account: string }): Promise<{ hash: string }> {
    const args = [BigInt(input.raceId), BigInt(input.petId)] as const;

    // Simulate before opening the wallet popup — surfaces the revert reason early
    // (e.g. leave cooldown not elapsed) instead of "unknown reason" after signing.
    try {
      await this.publicClient.simulateContract({
        address: PET_RACING_ADDRESS,
        abi: PET_RACING_ABI,
        functionName: "leaveRace",
        args,
        account: input.account as `0x${string}`,
      });
    } catch (simErr) {
      throw extractRevertError(simErr);
    }

    const hash = await this.abstractClient.writeContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "leaveRace",
      args,
    });
    return { hash };
  }

  async canLeaveRace(input: { raceId: string; petId: string; account: string }): Promise<{ ok: boolean; reason?: string }> {
    try {
      await this.publicClient.simulateContract({
        address: PET_RACING_ADDRESS,
        abi: PET_RACING_ABI,
        functionName: "leaveRace",
        args: [BigInt(input.raceId), BigInt(input.petId)],
        account: input.account as `0x${string}`,
      });
      return { ok: true };
    } catch (simErr) {
      return { ok: false, reason: extractRevertError(simErr).message };
    }
  }

  async claimReward(input: { raceId: string; petId: string }): Promise<{ hash: string }> {
    const hash = await this.abstractClient.writeContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "claimReward",
      args: [BigInt(input.raceId), BigInt(input.petId)],
    });
    return { hash };
  }

  async getPetIdsByOwner(ownerAddress: string): Promise<string[]> {
    const owner = ownerAddress.toLowerCase() as `0x${string}`;

    // GigaPetNFT doesn't implement ERC721Enumerable — enumerate via Transfer event logs.
    // Query all Transfer(to=owner) and Transfer(from=owner) to derive current holdings.
    const transferEvent = GIGA_PET_NFT_ABI.find((e) => e.name === "Transfer" && e.type === "event")!;

    const [received, sent] = await Promise.all([
      this.publicClient.getLogs({
        address: GIGA_PET_NFT_ADDRESS,
        event: transferEvent as AbiEvent,
        args: { to: owner },
        fromBlock: 0n,
      }),
      this.publicClient.getLogs({
        address: GIGA_PET_NFT_ADDRESS,
        event: transferEvent as AbiEvent,
        args: { from: owner },
        fromBlock: 0n,
      }),
    ]);

    type TransferArgs = { from: `0x${string}`; to: `0x${string}`; tokenId: bigint };
    const sentIds = new Set(sent.map((log) => String((log.args as TransferArgs).tokenId)));
    const owned = [
      ...new Set(
        received
          .map((log) => String((log.args as TransferArgs).tokenId))
          .filter((id) => !sentIds.has(id))
      ),
    ];
    return owned;
  }

  async waitForReceipt(hash: string): Promise<{ status: "success" | "reverted" }> {
    const receipt = await this.publicClient.waitForTransactionReceipt({
      hash: hash as `0x${string}`,
      timeout: 60_000,
      retryCount: 10,
      retryDelay: 2_000,
    });
    return { status: receipt.status };
  }
}
