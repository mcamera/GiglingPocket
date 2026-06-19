import { describe, expect, it } from "vitest";
import { rankByElo } from "../../src/lib/racing/leaderboard";

const g = (id: string) => ({ id, name: id, rarity: "uncommon" as const, faction: "" });

describe("rankByElo", () => {
  it("orders rows by ELO descending", () => {
    const rows = [
      { gigling: g("a"), giglingId: "a", elo: 1000 },
      { gigling: g("b"), giglingId: "b", elo: 1500 },
      { gigling: g("c"), giglingId: "c", elo: 1200 },
    ];
    const result = rankByElo(rows);
    expect(result.map((r) => r.giglingId)).toEqual(["b", "c", "a"]);
  });

  it("assigns 1-based contiguous ranks", () => {
    const rows = [
      { gigling: g("x"), giglingId: "x", elo: 800 },
      { gigling: g("y"), giglingId: "y", elo: 900 },
    ];
    const result = rankByElo(rows);
    expect(result[0].rank).toBe(1);
    expect(result[1].rank).toBe(2);
  });

  it("breaks ties by giglingId (lexicographic, stable)", () => {
    const rows = [
      { gigling: g("b"), giglingId: "b", elo: 1000 },
      { gigling: g("a"), giglingId: "a", elo: 1000 },
    ];
    const result = rankByElo(rows);
    expect(result[0].giglingId).toBe("a");
    expect(result[1].giglingId).toBe("b");
  });

  it("tiebreak is deterministic across multiple calls", () => {
    const rows = [
      { gigling: g("z"), giglingId: "z", elo: 500 },
      { gigling: g("a"), giglingId: "a", elo: 500 },
      { gigling: g("m"), giglingId: "m", elo: 500 },
    ];
    const r1 = rankByElo(rows).map((r) => r.giglingId);
    const r2 = rankByElo(rows).map((r) => r.giglingId);
    expect(r1).toEqual(r2);
    expect(r1).toEqual(["a", "m", "z"]);
  });

  it("returns empty array for empty input", () => {
    expect(rankByElo([])).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const rows = [
      { gigling: g("b"), giglingId: "b", elo: 100 },
      { gigling: g("a"), giglingId: "a", elo: 200 },
    ];
    rankByElo(rows);
    expect(rows[0].giglingId).toBe("b");
  });
});
