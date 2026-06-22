import { describe, expect, it } from "vitest";
import { toGigling, toGiglingSummary, toItemEvent, toRace } from "../../src/lib/racing/mappers";

describe("toGiglingSummary", () => {
  it("maps known fields", () => {
    const g = toGiglingSummary({ id: "p1", name: "Sparky", rarity: "rare", faction: "Fire" });
    expect(g).toEqual({ id: "p1", name: "Sparky", rarity: "rare", faction: "Fire", ownerAddress: null });
  });
  it("falls back to Gigling #id for missing name", () => {
    const g = toGiglingSummary({ id: "abc123xyz" });
    expect(g.name).toBe("Gigling #abc123xyz");
  });
  it("coerces unknown rarity to uncommon", () => {
    expect(toGiglingSummary({ id: "x", rarity: "bogus" }).rarity).toBe("uncommon");
  });
  it("handles null safely", () => {
    const g = toGiglingSummary(null);
    expect(g.id).toBe("unknown");
  });
  it("handles missing fields with safe defaults", () => {
    const g = toGiglingSummary({});
    expect(g.id).toBe("unknown");
    expect(g.rarity).toBe("uncommon");
  });
});

describe("toGigling", () => {
  const raw = {
    id: "p1", name: "Sparky", rarity: "epic", faction: "Water",
    stats: { start: 10, speed: 20, stamina: 30, finish: 40 },
    gender: "Male",
    trackPreference: "Wet",
    traits: [{ name: "Fierce", stars: 2 }],
    elo: 1500,
    ownerAddress: "0xabc",
  };
  it("maps full payload", () => {
    const g = toGigling(raw);
    expect(g.stats).toEqual({ start: 10, speed: 20, stamina: 30, finish: 40 });
    expect(g.traits).toEqual([{ name: "Fierce", stars: 2 }]);
    expect(g.elo).toBe(1500);
  });
  it("coerces missing stats to 0", () => {
    const g = toGigling({ id: "p2" });
    expect(g.stats).toEqual({ start: 0, speed: 0, stamina: 0, finish: 0 });
  });
  it("returns empty traits when missing", () => {
    expect(toGigling({ id: "p3" }).traits).toEqual([]);
  });
  it("null input → safe defaults", () => {
    const g = toGigling(null);
    expect(g.id).toBe("unknown");
    expect(g.stats.start).toBe(0);
  });
  it("never throws on malformed input", () => {
    expect(() => toGigling("garbage")).not.toThrow();
    expect(() => toGigling(42)).not.toThrow();
    expect(() => toGigling([])).not.toThrow();
  });
});

describe("toRace", () => {
  it("maps status from phase code", () => {
    const r = toRace({ id: "r1", phase: 2 });
    expect(r.status).toBe("resolving");
  });
  it("returns idle race on null input", () => {
    const r = toRace(null);
    expect(r.id).toBe("unknown");
    expect(r.status).toBe("idle");
  });
  it("maps participants array", () => {
    const r = toRace({ id: "r1", phase: 1, participants: [{ pet: { id: "p1" }, position: 1 }] });
    expect(r.participants).toHaveLength(1);
    expect(r.participants[0].gigling.id).toBe("p1");
    expect(r.participants[0].isLeading).toBe(true);
  });
  it("never throws on malformed input", () => {
    expect(() => toRace("garbage")).not.toThrow();
    expect(() => toRace([])).not.toThrow();
  });
});

describe("toItemEvent", () => {
  it("classifies event with target as sabotage", () => {
    const e = toItemEvent({ petId: "p1", targetId: "p2", itemName: "Rock" });
    expect(e?.kind).toBe("sabotage");
    expect(e?.targetGiglingId).toBe("p2");
  });
  it("classifies event without target as boost", () => {
    const e = toItemEvent({ petId: "p1", itemName: "Carrot" });
    expect(e?.kind).toBe("boost");
    expect(e?.targetGiglingId).toBeNull();
  });
  it("returns null when no source id", () => {
    expect(toItemEvent({ itemName: "Rock" })).toBeNull();
  });
  it("returns null for non-object input", () => {
    expect(toItemEvent(null)).toBeNull();
    expect(toItemEvent("event")).toBeNull();
  });
  it("assigns item name with fallback", () => {
    const e = toItemEvent({ petId: "p1" });
    expect(e?.itemName).toBe("Item");
  });
});
