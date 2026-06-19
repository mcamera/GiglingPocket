import type { Gigling } from "../racing/types";

export type EligibilityStatus =
  | { kind: "eligible" }
  | { kind: "locked" }
  | { kind: "cooldown"; until?: number }
  | { kind: "in-race"; raceId?: string };

export interface OwnedGigling {
  gigling: Gigling;
  eligibility: EligibilityStatus;
}

export interface PendingClaim {
  giglingId: string;
  raceId: string;
  amountWei: bigint;
  label: string;
}

export interface PendingClaims {
  items: PendingClaim[];
  count: number;
  totalWei: bigint;
}
