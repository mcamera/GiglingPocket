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

export function useLeaderboard(apiClient: RacingApiClient) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [state, setState] = useState<LeaderboardState>("loading");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let cancelled = false;

    apiClient.getEloLeaderboard(ctrl.signal).then(async (raw) => {
      const list = extractEntries(raw);
      if (!list) { if (!cancelled) setState("error"); return; }

      const unranked = list.map((item) => {
        const r = item as Record<string, unknown>;
        // Leaderboard entries carry the pet fields at the top level (petId, elo,
        // rarityName, factionName) but no display name — enriched below.
        const summary = toGiglingSummary(r.pet ?? r.gigling ?? item);
        return {
          gigling: summary,
          giglingId: summary.id,
          elo: typeof r.elo === "number" ? r.elo : 0,
        };
      });

      const ranked = rankByElo(unranked);
      if (cancelled) return;
      setRows(ranked);
      setState("ready");

      // Best-effort: enrich rows with real gigling names (entries carry none).
      const ids = ranked.map((row) => row.giglingId).filter((id) => id && id !== "unknown");
      if (ids.length === 0) return;
      try {
        const profilesRaw = await apiClient.getPetProfiles(ids, ctrl.signal);
        if (cancelled) return;
        const pr = profilesRaw as Record<string, unknown> | null;
        const profiles = Array.isArray(profilesRaw)
          ? profilesRaw
          : ((pr?.pets ?? pr?.data ?? pr?.profiles) as unknown[] | undefined);
        if (!Array.isArray(profiles)) return;
        const nameById = new Map<string, string>();
        for (const p of profiles) {
          const profile = p as Record<string, unknown>;
          const id = String(profile.id ?? profile.petId ?? profile.tokenId ?? "");
          const name = String(profile.name ?? profile.petName ?? "");
          if (id && name) nameById.set(id, name);
        }
        if (nameById.size === 0) return;
        setRows((prev) =>
          prev.map((row) =>
            nameById.has(row.giglingId)
              ? { ...row, gigling: { ...row.gigling, name: nameById.get(row.giglingId)! } }
              : row,
          ),
        );
      } catch {
        // keep placeholder names — names are a nice-to-have, not required
      }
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
