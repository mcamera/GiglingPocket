import { describe, expect, it } from "vitest";
import { factionAtPositionM } from "../../src/lib/racing/scene/factionZone";
import type { TrackSegment } from "../../src/lib/racing/types";

const segs: TrackSegment[] = [
  { startM: 0, endM: 100, factionId: 1 },
  { startM: 100, endM: 200, factionId: 2 },
  { startM: 200, endM: 300, factionId: 3 },
];

describe("factionAtPositionM", () => {
  it("mid-segment returns that faction", () => expect(factionAtPositionM(segs, 50)).toBe(1));
  it("mid second segment", () => expect(factionAtPositionM(segs, 150)).toBe(2));
  it("exact boundary picks next segment", () => expect(factionAtPositionM(segs, 100)).toBe(2));
  it("exact second boundary picks next", () => expect(factionAtPositionM(segs, 200)).toBe(3));
  it("below range clamps to first faction", () => expect(factionAtPositionM(segs, -10)).toBe(1));
  it("above range clamps to last faction", () => expect(factionAtPositionM(segs, 500)).toBe(3));
  it("empty segments → 0 (neutral)", () => expect(factionAtPositionM([], 50)).toBe(0));
  it("m=0 returns first segment faction", () => expect(factionAtPositionM(segs, 0)).toBe(1));
  it("m at last endM clamps to last", () => expect(factionAtPositionM(segs, 300)).toBe(3));
});
