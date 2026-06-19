"use client";

import { useCallback, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { Gigling } from "../lib/racing/types";
import { toGigling } from "../lib/racing/mappers";
import { checkAddress } from "../lib/racing/address";

type RosterState = "idle" | "loading" | "ready" | "empty" | "invalid" | "error";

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

  const lookup = useCallback(async (input: string) => {
    const check = checkAddress(input);
    if (!check.ok) {
      setState(check.reason === "empty" ? "idle" : "invalid");
      return;
    }

    const addr = check.normalized;
    setValidatedAddress(addr);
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
        return;
      }

      // Step 2: batch-fetch performance stats for display (wins, elo, rarity if available)
      const statsRaw = await apiClient.getPetStatsBatch(petIds, ctrl.signal);
      const rawStats = statsRaw as Record<string, unknown>;
      // API returns { success, stats: [...] } — not .data
      const statsList = (Array.isArray(statsRaw)
        ? statsRaw
        : (rawStats?.stats ?? rawStats?.data ?? [])
      ) as unknown[];

      // Build a lookup by petId so we can enrich even if order differs
      const statsById = new Map<string, Record<string, unknown>>();
      for (const s of statsList) {
        const sr = s as Record<string, unknown>;
        const pid = String(sr.petId ?? sr.id ?? "");
        if (pid) statsById.set(pid, sr);
      }

      // Build minimal Gigling objects from petIds + available stats data.
      // The REST API has no name/rarity/attributes endpoint; we display what we have.
      const list = petIds.map((petId) => toGigling(statsById.get(petId) ?? { petId }));
      setGiglings(list);
      setState(list.length === 0 ? "empty" : "ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error");
    }
  }, [apiClient]);

  return { giglings, state, validatedAddress, lookup };
}
