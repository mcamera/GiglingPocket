import type { PublicClient } from "viem";
import type { AbstractClient } from "@abstract-foundation/agw-client";
import type { PetRacingClient } from "./PetRacingClient";
import { PET_RACING_ABI, GIGA_PET_NFT_ABI } from "./abi";
import { PET_RACING_ADDRESS, GIGA_PET_NFT_ADDRESS } from "./constants";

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
    hookData?: `0x${string}`;
  }): Promise<{ hash: string }> {
    const hash = await this.abstractClient.writeContract({
      address: PET_RACING_ADDRESS,
      abi: PET_RACING_ABI,
      functionName: "joinRace",
      args: [BigInt(input.raceId), BigInt(input.petId), input.hookData ?? "0x"],
      // AGW fails with value: 0n — omit the field entirely for free races
      ...(input.feeWei > 0n ? { value: input.feeWei } : {}),
    });
    return { hash };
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
