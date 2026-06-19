"use client";

import { useCallback, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { Gigling } from "../lib/racing/types";
import { toGigling } from "../lib/racing/mappers";
import { checkAddress } from "../lib/racing/address";

type RosterState = "idle" | "loading" | "ready" | "empty" | "invalid" | "error";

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
      const raw = await apiClient.getRosterByAddress(addr, ctrl.signal);
      // T031 spike: field name depends on which endpoint is confirmed
      const r = raw as Record<string, unknown>;
      const rawList = (Array.isArray(raw) ? raw : r.pets ?? r.giglings ?? r.data) as unknown[] | undefined;
      const list = rawList?.map(toGigling) ?? [];
      setGiglings(list);
      setState(list.length === 0 ? "empty" : "ready");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error");
    }
  }, [apiClient]);

  return { giglings, state, validatedAddress, lookup };
}
