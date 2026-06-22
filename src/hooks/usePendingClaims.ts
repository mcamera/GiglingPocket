"use client";

import { useEffect, useState } from "react";
import type { PetRacingClient } from "../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import { aggregateClaims } from "../lib/player/claims";
import type { PendingClaim } from "../lib/player/types";

/** Returns the number of unclaimed rewards for the Player menu badge. */
export function usePendingClaimsCount(
  address: string | null,
  chainClient: PetRacingClient,
  _apiClient: RacingApiClient,
): number {
  const { count } = usePendingClaims(address, chainClient, _apiClient);
  return count;
}

interface PendingClaimsResult {
  claims: PendingClaim[];
  count: number;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/** Aggregates unclaimed rewards for the connected address across all resolved races. */
export function usePendingClaims(
  address: string | null,
  chainClient: PetRacingClient,
  apiClient: RacingApiClient,
): PendingClaimsResult {
  const [claims, setClaims] = useState<PendingClaim[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = () => setTick((t) => t + 1);

  useEffect(() => {
    if (!address) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setClaims([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const result = await aggregateClaims(address, chainClient, apiClient);
        if (!cancelled) {
          setClaims(result);
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message ?? "Failed to load claims");
          setLoading(false);
        }
      }
    })();

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, tick]);

  return { claims, count: claims.length, loading, error, refetch };
}
