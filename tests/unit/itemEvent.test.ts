import { describe, expect, it } from "vitest";
import { toItemEvent } from "../../src/lib/racing/mappers";

describe("toItemEvent — classification", () => {
  it("classifies event with targetId as sabotage", () => {
    const e = toItemEvent({ petId: "p1", targetId: "p2", itemName: "Rock" });
    expect(e?.kind).toBe("sabotage");
    expect(e?.targetGiglingId).toBe("p2");
    expect(e?.sourceGiglingId).toBe("p1");
  });

  it("classifies event without targetId as boost", () => {
    const e = toItemEvent({ petId: "p1", itemName: "Carrot" });
    expect(e?.kind).toBe("boost");
    expect(e?.targetGiglingId).toBeNull();
  });

  it("falls back to boost when targetId is empty string", () => {
    const e = toItemEvent({ petId: "p1", targetId: "", itemName: "Carrot" });
    expect(e?.kind).toBe("boost");
  });
});

describe("toItemEvent — null/invalid input", () => {
  it("returns null when no source id present", () => {
    expect(toItemEvent({ itemName: "Rock" })).toBeNull();
  });
  it("returns null for null input", () => {
    expect(toItemEvent(null)).toBeNull();
  });
  it("returns null for string input", () => {
    expect(toItemEvent("event-string")).toBeNull();
  });
  it("returns null for number input", () => {
    expect(toItemEvent(42)).toBeNull();
  });
});

describe("toItemEvent — fields", () => {
  it("uses id field for deduplication key", () => {
    const e = toItemEvent({ id: "evt-1", petId: "p1", itemName: "Rock" });
    expect(e?.id).toBe("evt-1");
  });

  it("generates fallback id when missing", () => {
    const e = toItemEvent({ petId: "p1", itemName: "Rock" });
    expect(e?.id).toMatch(/p1-/);
  });

  it("falls back to 'Item' for missing itemName", () => {
    const e = toItemEvent({ petId: "p1" });
    expect(e?.itemName).toBe("Item");
  });

  it("uses timestamp field for at", () => {
    const e = toItemEvent({ petId: "p1", timestamp: 1234567890 });
    expect(e?.at).toBe(1234567890);
  });

  it("accepts sourcePetId alias", () => {
    const e = toItemEvent({ sourcePetId: "p3", itemName: "Speed" });
    expect(e?.sourceGiglingId).toBe("p3");
  });
});
