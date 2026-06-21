"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PetRacingClient } from "../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { OwnedGigling } from "../lib/player/types";
import type { Gigling } from "../lib/racing/types";
import { classifyEligibility } from "../lib/player/eligibility";
import { toGigling } from "../lib/racing/mappers";
import { useRoster } from "./useRoster";

type MyGiglingsState = "idle" | "loading" | "ready" | "empty" | "no-wallet" | "error";

export function useMyGiglings(
  address: string | null,
  chainClient: PetRacingClient | null,
  apiClient: RacingApiClient,
): { giglings: OwnedGigling[]; state: MyGiglingsState } {
  const [giglings, setGiglings] = useState<OwnedGigling[]>([]);
  const [state, setState] = useState<MyGiglingsState>("idle");
  const abortRef = useRef<AbortController | null>(null);

  // Roster = race-history based discovery (used as fallback / supplementary source)
  const { giglings: rosterGiglings, state: rosterState, lookup } = useRoster(apiClient);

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
      // Only fall back to race-history roster when chain client is unavailable
      if (!chainClient) lookup(address);
    }
  }, [address, chainClient, lookup]);

  const attachEligibility = useCallback(async (baseGiglings: Gigling[]) => {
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
  }, [chainClient, address]);

  // Primary path: on-chain ownership query merges with roster profiles
  useEffect(() => {
    if (!address || !chainClient) return;

    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState("loading");

    async function fetchFromChain() {
      try {
        // Get all token IDs directly from the NFT contract — includes newly minted pets
        console.log("[MyGiglings] getPetIdsByOwner →", address);
        const chainIds = await chainClient!.getPetIdsByOwner(address!);
        console.log("[MyGiglings] chain IDs:", chainIds);
        if (cancelled) return;

        if (chainIds.length === 0) {
          // No pets on-chain, fall through to roster
          console.log("[MyGiglings] no chain IDs, falling back to roster");
          return;
        }

        // Fetch profiles for chain-discovered IDs
        const profilesRaw = await apiClient.getPetProfiles(chainIds);
        if (cancelled) return;

        const r = profilesRaw as Record<string, unknown>;
        const list = (Array.isArray(profilesRaw)
          ? profilesRaw
          : ((r?.pets ?? r?.data ?? []) as unknown[])
        ) as unknown[];

        console.log("[MyGiglings] profiles returned:", list.length, "for", chainIds.length, "IDs");
        const profileById = new Map<string, Record<string, unknown>>();
        for (const p of list) {
          const pr = p as Record<string, unknown>;
          const pid = String(pr.id ?? pr.petId ?? "");
          if (pid) profileById.set(pid, pr);
        }

        // Merge: chain IDs as primary order, fill profile gaps with stub
        const merged = chainIds.map((id) => toGigling(profileById.get(id) ?? { id }));
        console.log("[MyGiglings] merged giglings:", merged.map(g => `${g.id}:${g.name}`));
        if (!cancelled) void attachEligibility(merged);
      } catch (e) {
        // Chain read failed — roster fallback will handle it via rosterState effect below
        console.warn("[MyGiglings] chain fetch failed:", (e as Error).message);
      }
    }

    void fetchFromChain();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, chainClient, apiClient]);

  // Fallback: use race-history roster only when chainClient is unavailable
  useEffect(() => {
    if (chainClient) return; // chain path handles everything when wallet connected
    if (rosterState === "loading") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (giglings.length === 0) setState("loading");
      return;
    }
    if (rosterState === "empty" && giglings.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGiglings([]);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("empty");
      return;
    }
    if (rosterState === "error" && giglings.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("error");
      return;
    }
    if (rosterState === "ready" && rosterGiglings.length > 0) {
      void attachEligibility(rosterGiglings);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chainClient, rosterState, rosterGiglings]);

  return { giglings, state };
}
