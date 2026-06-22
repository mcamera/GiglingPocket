import type { PetRacingClient } from "../chain/PetRacingClient";
import type { RacingApiClient } from "../racing/RacingApiClient";
import type { PendingClaim } from "./types";

/** Extracts unique petIds from race history for the given address. */
function extractPetIds(raw: unknown, address: string): { petId: string; raceId: string }[] {
  const r = raw as Record<string, unknown> | null;
  const rows = Array.isArray(raw)
    ? raw
    : (r?.races ?? r?.data ?? []) as unknown[];

  const pairs: { petId: string; raceId: string }[] = [];
  const seen = new Set<string>();
  const addr = address.toLowerCase();

  for (const row of rows) {
    const r = row as Record<string, unknown>;
    const raceId = String(r.id ?? r.raceId ?? "");
    if (!raceId || raceId === "unknown") continue;

    // Only resolved races can have claimable rewards
    const phase = typeof r.phase === "number" ? r.phase : -1;
    if (phase !== 3) continue;

    const participants = r.participants ?? r.entries ?? r.pets ?? r.racers;
    if (Array.isArray(participants)) {
      for (const p of participants) {
        const pr = p as Record<string, unknown>;
        const owner = String(pr.owner ?? pr.ownerAddress ?? "").toLowerCase();
        if (owner === addr) {
          const petId = String(pr.petId ?? pr.pet_id ?? pr.id ?? "");
          const key = `${raceId}:${petId}`;
          if (petId && !seen.has(key)) {
            seen.add(key);
            pairs.push({ petId, raceId });
          }
        }
      }
    }
  }

  return pairs;
}

/**
 * Resolves pending claims for the given address by:
 * 1. Fetching race history (resolved races) from REST API
 * 2. Calling getPetPayout on-chain for each (raceId, petId) pair
 * 3. Returning pairs where amount > 0 and !claimed
 */
export async function aggregateClaims(
  address: string,
  chainClient: PetRacingClient,
  apiClient: RacingApiClient,
): Promise<PendingClaim[]> {
  const historyRaw = await apiClient.getRacesByAddress(address);
  const pairs = extractPetIds(historyRaw, address);

  if (pairs.length === 0) return [];

  const payouts = await Promise.allSettled(
    pairs.map(async ({ raceId, petId }) => {
      const payout = await chainClient.getPetPayout(raceId, petId);
      return { raceId, petId, ...payout };
    }),
  );

  const pending: PendingClaim[] = [];
  for (const result of payouts) {
    if (result.status !== "fulfilled") continue;
    const { raceId, petId, amount, claimed } = result.value;
    if (amount > 0n && !claimed) {
      pending.push({
        giglingId: petId,
        raceId,
        amountWei: amount,
        label: `Race #${raceId} — Gigling #${petId}`,
      });
    }
  }

  return pending;
}
