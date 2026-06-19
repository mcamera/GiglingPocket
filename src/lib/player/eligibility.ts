import type { PetRacingClient } from "../chain/PetRacingClient";
import type { EligibilityStatus } from "./types";

/**
 * Determines why a pet can or cannot race by querying the contract.
 * Uses canPetRace as the authoritative gate; if ineligible, checks cooldown to
 * distinguish between cooldown and locked/in-race states.
 */
export async function classifyEligibility(
  petId: string,
  ownerAddress: string,
  client: PetRacingClient,
): Promise<EligibilityStatus> {
  const canRace = await client.canPetRace(petId, ownerAddress);
  if (canRace) return { kind: "eligible" };

  const cooldownEnd = await client.getPetCooldownEnd(petId);
  const now = Math.floor(Date.now() / 1000);
  if (cooldownEnd > now) {
    return { kind: "cooldown", until: cooldownEnd * 1000 };
  }

  // canPetRace false but no cooldown → assume locked or actively in a race.
  // Without a separate "isInRace" read, we conservatively classify as locked.
  return { kind: "locked" };
}

/** Synchronous eligibility check from already-fetched values — used for re-validation. */
export function isEligible(status: EligibilityStatus): boolean {
  return status.kind === "eligible";
}
