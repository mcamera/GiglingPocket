"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PetRacingClient } from "../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { OwnedGigling } from "../lib/player/types";
import { classifyEligibility } from "../lib/player/eligibility";
import { useRoster } from "./useRoster";

type MyGiglingsState = "idle" | "loading" | "ready" | "empty" | "no-wallet" | "error";

/**
 * Fetches the connected player's owned giglings and attaches eligibility status
 * via on-chain reads through PetRacingClient.
 */
export function useMyGiglings(
  address: string | null,
  chainClient: PetRacingClient | null,
  apiClient: RacingApiClient,
): { giglings: OwnedGigling[]; state: MyGiglingsState } {
  const [giglings, setGiglings] = useState<OwnedGigling[]>([]);
  const [state, setState] = useState<MyGiglingsState>("idle");
  const abortRef = useRef<AbortController | null>(null);

  const { giglings: baseGiglings, state: rosterState, lookup } = useRoster(apiClient);

  // Trigger roster lookup when address changes
  const prevAddressRef = useRef<string | null>(null);
  useEffect(() => {
    if (!address) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("no-wallet");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGiglings([]);
      return;
    }
    if (address !== prevAddressRef.current) {
      prevAddressRef.current = address;
      lookup(address);
    }
  }, [address, lookup]);

  // Once roster is ready, attach eligibility from chain
  const attachEligibility = useCallback(async () => {
    if (!chainClient || !address || baseGiglings.length === 0) return;

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState("loading");

    try {
      const owned: OwnedGigling[] = await Promise.all(
        baseGiglings.map(async (gigling) => {
          const eligibility = await classifyEligibility(gigling.id, address, chainClient);
          return { gigling, eligibility };
        }),
      );
      if (!ctrl.signal.aborted) {
        setGiglings(owned);
        setState(owned.length === 0 ? "empty" : "ready");
      }
    } catch {
      if (!ctrl.signal.aborted) setState("error");
    }
  }, [chainClient, address, baseGiglings]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (rosterState === "ready") void attachEligibility();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else if (rosterState === "empty") { setGiglings([]); setState("empty"); }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else if (rosterState === "loading") setState("loading");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else if (rosterState === "error") setState("error");
  }, [rosterState, attachEligibility]);

  return { giglings, state };
}
