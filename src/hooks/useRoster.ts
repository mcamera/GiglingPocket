"use client";

import { useCallback, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { Gigling } from "../lib/racing/types";
import { toGigling } from "../lib/racing/mappers";
import { checkAddress } from "../lib/racing/address";

type RosterState = "idle" | "loading" | "ready" | "empty" | "invalid" | "error";

// Module-level cache (survives RosterScreen unmount/remount) so returning to the
// roster from a gigling detail restores the last result instantly, no refetch.
const rosterCache = new Map<string, { giglings: Gigling[]; state: RosterState }>();

/** Extract unique pet/gigling IDs from a raw race-history response. */
function extractPetIds(raw: unknown, address: string): string[] {
  const r = raw as Record<string, unknown> | null;
  const rows = Array.isArray(raw)
    ? raw
    : (r?.races ?? r?.data ?? []) as unknown[];

  const ids = new Set<string>();
  const addr = address.toLowerCase();

  for (const row of rows) {
    const r = row as Record<string, unknown>;

    // Direct petId field on the race-history entry
    const direct = r.petId ?? r.pet_id ?? r.giglingId ?? r.gigling_id;
    if (direct != null) { ids.add(String(direct)); continue; }

    // Participants array — find the one whose owner matches the address
    const participants = r.participants ?? r.entries ?? r.pets ?? r.racers;
    if (Array.isArray(participants)) {
      for (const p of participants) {
        const pr = p as Record<string, unknown>;
        const owner = String(pr.owner ?? pr.ownerAddress ?? "").toLowerCase();
        if (owner === addr) {
          const pid = pr.petId ?? pr.pet_id ?? pr.id ?? pr.giglingId;
          if (pid != null) ids.add(String(pid));
        }
      }
    }
  }

  return [...ids];
}

export function useRoster(apiClient: RacingApiClient) {
  const [giglings, setGiglings] = useState<Gigling[]>([]);
  const [state, setState] = useState<RosterState>("idle");
  const [validatedAddress, setValidatedAddress] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  const lookup = useCallback(async (input: string, opts?: { useCache?: boolean }) => {
    const check = checkAddress(input);
    if (!check.ok) {
      setState(check.reason === "empty" ? "idle" : "invalid");
      return;
    }

    const addr = check.normalized;
    setValidatedAddress(addr);

    // Restore from cache instantly (used when returning to the screen).
    if (opts?.useCache) {
      const cached = rosterCache.get(addr);
      if (cached) {
        setGiglings(cached.giglings);
        setState(cached.state);
        return;
      }
    }

    setState("loading");
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      // Step 1: fetch race history to extract petIds
      const historyRaw = await apiClient.getRacesByAddress(addr, ctrl.signal);
      const petIds = extractPetIds(historyRaw, addr);

      if (petIds.length === 0) {
        setGiglings([]);
        setState("empty");
        rosterCache.set(addr, { giglings: [], state: "empty" });
        return;
      }

      // Step 2: fetch full pet profiles (name, rarity, faction, stats, ELO)
      const profilesRaw = await apiClient.getPetProfiles(petIds, ctrl.signal);
      const rawProfiles = profilesRaw as Record<string, unknown>;
      // giglingracing.com returns { success, pets: [...] }
      const profilesList = (Array.isArray(profilesRaw)
        ? profilesRaw
        : (rawProfiles?.pets ?? rawProfiles?.data ?? [])
      ) as unknown[];

      // Build lookup by id so we can map in petId order
      const profileById = new Map<string, Record<string, unknown>>();
      for (const p of profilesList) {
        const pr = p as Record<string, unknown>;
        const pid = String(pr.id ?? pr.petId ?? "");
        if (pid) profileById.set(pid, pr);
      }

      const list = petIds.map((petId) => toGigling(profileById.get(petId) ?? { id: petId }));
      const finalState: RosterState = list.length === 0 ? "empty" : "ready";
      setGiglings(list);
      setState(finalState);
      rosterCache.set(addr, { giglings: list, state: finalState });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error");
    }
  }, [apiClient]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setGiglings([]);
    setValidatedAddress("");
    setState("idle");
  }, []);

  return { giglings, state, validatedAddress, lookup, reset };
}
