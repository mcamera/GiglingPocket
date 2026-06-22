import type { LeaderboardRow } from "./types";

type RowWithoutRank = Omit<LeaderboardRow, "rank">;

/** Sort by ELO descending, stable tiebreak by giglingId, then assign 1-based rank. */
export function rankByElo(rows: RowWithoutRank[]): LeaderboardRow[] {
  return [...rows]
    .sort((a, b) => b.elo - a.elo || a.giglingId.localeCompare(b.giglingId))
    .map((row, i) => ({ ...row, rank: i + 1 }));
}
