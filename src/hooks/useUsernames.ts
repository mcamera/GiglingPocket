"use client";

import { useEffect, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";

// Module-level cache (addrLower → username | null) shared across screens, so a
// given wallet's username is fetched at most once per session. `null` means
// "looked up, no username".
const cache = new Map<string, string | null>();

function extractUsername(raw: unknown): string | null {
  const r = raw as Record<string, unknown> | null;
  const name = r?.primaryUsername;
  return typeof name === "string" && name.length > 0 ? name : null;
}

/**
 * Resolves wallet addresses to Gigaverse usernames (best-effort, cached).
 * Returns a Map keyed by lowercased address; entries appear as they resolve.
 */
export function useUsernames(
  addresses: (string | null | undefined)[],
  apiClient: RacingApiClient,
): Map<string, string> {
  // Bumped only after async lookups settle, to re-render with fresh cache reads.
  const [, bump] = useState(0);

  // Stable dependency: the sorted set of unique lowercased addresses.
  const unique = Array.from(
    new Set(addresses.filter((a): a is string => !!a).map((a) => a.toLowerCase())),
  );
  const key = unique.slice().sort().join(",");

  useEffect(() => {
    const missing = unique.filter((addr) => !cache.has(addr));
    if (missing.length === 0) return;
    let cancelled = false;

    void Promise.all(
      missing.map(async (addr) => {
        try {
          cache.set(addr, extractUsername(await apiClient.getAccount(addr)));
        } catch {
          cache.set(addr, null); // don't hammer a failing address again
        }
      }),
    ).then(() => {
      if (!cancelled) bump((n) => n + 1); // async — safe to setState here
    });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, apiClient]);

  // Build the result from the cache at render time (covers already-cached addrs
  // synchronously and newly-resolved ones after the bump re-render).
  const result = new Map<string, string>();
  for (const addr of unique) {
    const name = cache.get(addr);
    if (name) result.set(addr, name);
  }
  return result;
}
