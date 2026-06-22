"use client";

import { useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { LeaderboardRow } from "../lib/racing/types";
import { toGiglingSummary } from "../lib/racing/mappers";
import { rankByElo } from "../lib/racing/leaderboard";

type LeaderboardState = "loading" | "ready" | "error";

/** Pulls the leaderboard array out of whatever envelope the API returns. */
function extractEntries(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  const r = raw as Record<string, unknown> | null;
  const list = r?.entries ?? r?.rankings ?? r?.data ?? r?.leaderboard;
  return Array.isArray(list) ? list : null;
}

/** Owner's Gigaverse username from the entry's ownerSummary, if present. */
function extractUsername(entry: Record<string, unknown>): string | null {
  const owner = entry.ownerSummary as Record<string, unknown> | undefined;
  const name = owner?.username ?? entry.username;
  return typeof name === "string" && name.length > 0 ? name : null;
}

export function useLeaderboard(apiClient: RacingApiClient) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [state, setState] = useState<LeaderboardState>("loading");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let cancelled = false;

    apiClient.getEloLeaderboard(ctrl.signal).then((raw) => {
      const list = extractEntries(raw);
      if (!list) { if (!cancelled) setState("error"); return; }

      const unranked = list.map((item) => {
        const r = item as Record<string, unknown>;
        // Each entry carries the pet fields at the top level (petId, elo,
        // rarityName, factionName) plus ownerSummary.username for the player.
        const summary = toGiglingSummary(r.pet ?? r.gigling ?? item);
        return {
          gigling: summary,
          giglingId: summary.id,
          elo: typeof r.elo === "number" ? r.elo : 0,
          username: extractUsername(r),
        };
      });

      if (cancelled) return;
      setRows(rankByElo(unranked));
      setState("ready");
    }).catch((e) => {
      if ((e as Error).name !== "AbortError" && !cancelled) setState("error");
    });

    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [apiClient]);

  return { rows, state };
}
