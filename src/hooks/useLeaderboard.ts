"use client";

import { useEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../lib/racing/RacingApiClient";
import type { LeaderboardRow } from "../lib/racing/types";
import { toGiglingSummary } from "../lib/racing/mappers";
import { rankByElo } from "../lib/racing/leaderboard";

type LeaderboardState = "loading" | "ready" | "error";

export function useLeaderboard(apiClient: RacingApiClient) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [state, setState] = useState<LeaderboardState>("loading");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    apiClient.getEloLeaderboard(ctrl.signal).then((raw) => {
      const list = Array.isArray(raw) ? raw : (raw as Record<string, unknown>)?.data ?? (raw as Record<string, unknown>)?.leaderboard;
      if (!Array.isArray(list)) { setState("error"); return; }

      const unranked = list.map((item) => {
        const r = item as Record<string, unknown>;
        const summary = toGiglingSummary(r.pet ?? r.gigling ?? item);
        return {
          gigling: summary,
          giglingId: summary.id,
          elo: typeof r.elo === "number" ? r.elo : 0,
        };
      });

      setRows(rankByElo(unranked));
      setState("ready");
    }).catch((e) => {
      if ((e as Error).name !== "AbortError") setState("error");
    });

    return () => {
      abortRef.current?.abort();
    };
  }, [apiClient]);

  return { rows, state };
}
