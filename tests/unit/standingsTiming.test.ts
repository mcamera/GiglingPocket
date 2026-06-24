import { describe, expect, it } from "vitest";
import {
  finishSecondsFor,
  gapToWinnerSeconds,
  formatTotalTime,
  formatGap,
} from "../../src/lib/racing/standingsTiming";

describe("finishSecondsFor", () => {
  it("multiplies tick by secondsPerTick", () => {
    expect(finishSecondsFor(40, 0.1)).toBeCloseTo(4);
  });
  it("returns undefined when finishedAtTick is null", () => {
    expect(finishSecondsFor(null, 0.1)).toBeUndefined();
  });
  it("handles tick 0 (instant finish)", () => {
    expect(finishSecondsFor(0, 0.1)).toBe(0);
  });
});

describe("gapToWinnerSeconds", () => {
  it("returns the positive difference", () => {
    expect(gapToWinnerSeconds(5, 4)).toBeCloseTo(1);
  });
  it("returns 0 when times are equal (tie)", () => {
    expect(gapToWinnerSeconds(4, 4)).toBe(0);
  });
  it("clamps to 0 when entry is somehow faster than winner", () => {
    expect(gapToWinnerSeconds(3, 4)).toBe(0);
  });
  it("returns undefined when entrySeconds is undefined", () => {
    expect(gapToWinnerSeconds(undefined, 4)).toBeUndefined();
  });
  it("returns undefined when winnerSeconds is undefined", () => {
    expect(gapToWinnerSeconds(5, undefined)).toBeUndefined();
  });
  it("returns undefined when both are undefined", () => {
    expect(gapToWinnerSeconds(undefined, undefined)).toBeUndefined();
  });
});

describe("formatTotalTime", () => {
  it("formats sub-60s as seconds with 1 decimal", () => {
    expect(formatTotalTime(12.37)).toBe("12.4s");
  });
  it("formats exactly 0", () => {
    expect(formatTotalTime(0)).toBe("0.0s");
  });
  it("formats exactly 59.9s", () => {
    expect(formatTotalTime(59.9)).toBe("59.9s");
  });
  it("formats 60s as M:SS.s", () => {
    expect(formatTotalTime(60)).toBe("1:00.0");
  });
  it("formats 63.2s as M:SS.s", () => {
    expect(formatTotalTime(63.2)).toBe("1:03.2");
  });
  it("formats 125.5s correctly", () => {
    expect(formatTotalTime(125.5)).toBe("2:05.5");
  });
});

describe("formatGap", () => {
  it("formats a gap with + prefix and 2 decimals", () => {
    expect(formatGap(1.234)).toBe("+1.23s");
  });
  it("formats zero gap", () => {
    expect(formatGap(0)).toBe("+0.00s");
  });
  it("formats a large gap", () => {
    expect(formatGap(10.5)).toBe("+10.50s");
  });
});
