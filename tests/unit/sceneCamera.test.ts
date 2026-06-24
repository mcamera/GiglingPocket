import { describe, expect, it } from "vitest";
import { selectAdjacentRunner, cameraFocusPositionM } from "../../src/lib/racing/scene/camera";
import type { RunnerPos } from "../../src/lib/racing/scene/camera";

const twoRunners: RunnerPos[] = [
  { id: "a", positionM: 200, rank: 1, slot: 0 },
  { id: "b", positionM: 100, rank: 2, slot: 1 },
];

const eightRunners: RunnerPos[] = [
  { id: "r1", positionM: 800, rank: 1, slot: 0 },
  { id: "r2", positionM: 700, rank: 2, slot: 1 },
  { id: "r3", positionM: 600, rank: 3, slot: 2 },
  { id: "r4", positionM: 500, rank: 4, slot: 3 },
  { id: "r5", positionM: 400, rank: 5, slot: 4 },
  { id: "r6", positionM: 300, rank: 6, slot: 5 },
  { id: "r7", positionM: 200, rank: 7, slot: 6 },
  { id: "r8", positionM: 100, rank: 8, slot: 7 },
];

describe("selectAdjacentRunner", () => {
  it("up from behind runner selects the one ahead", () => {
    expect(selectAdjacentRunner(twoRunners, "b", "up")).toBe("a");
  });
  it("down from front runner selects the one behind", () => {
    expect(selectAdjacentRunner(twoRunners, "a", "down")).toBe("b");
  });
  it("up at front clamps (returns front id)", () => {
    expect(selectAdjacentRunner(twoRunners, "a", "up")).toBe("a");
  });
  it("down at back clamps (returns back id)", () => {
    expect(selectAdjacentRunner(twoRunners, "b", "down")).toBe("b");
  });
  it("null selection up → leader's neighbor (clamped at front = leader)", () => {
    // null means follow-leader, up from leader should stay on leader
    expect(selectAdjacentRunner(twoRunners, null, "up")).toBe("a");
  });
  it("null selection down → selects runner behind leader", () => {
    expect(selectAdjacentRunner(twoRunners, null, "down")).toBe("b");
  });
  it("8-runner: up from 4th selects 3rd", () => {
    expect(selectAdjacentRunner(eightRunners, "r4", "up")).toBe("r3");
  });
  it("8-runner: down from 5th selects 6th", () => {
    expect(selectAdjacentRunner(eightRunners, "r5", "down")).toBe("r6");
  });
  it("8-runner: up from 1st clamps at r1", () => {
    expect(selectAdjacentRunner(eightRunners, "r1", "up")).toBe("r1");
  });
  it("8-runner: down from last clamps at r8", () => {
    expect(selectAdjacentRunner(eightRunners, "r8", "down")).toBe("r8");
  });
});

describe("cameraFocusPositionM", () => {
  it("null selection → leader positionM (highest)", () => {
    expect(cameraFocusPositionM(twoRunners, null)).toBe(200);
  });
  it("selected runner focus", () => {
    expect(cameraFocusPositionM(twoRunners, "b")).toBe(100);
  });
  it("8-runner: null → leader (r1)", () => {
    expect(cameraFocusPositionM(eightRunners, null)).toBe(800);
  });
  it("8-runner: selected middle runner", () => {
    expect(cameraFocusPositionM(eightRunners, "r4")).toBe(500);
  });
  it("empty list → 0", () => {
    expect(cameraFocusPositionM([], null)).toBe(0);
  });
});

describe("tie-breaking by rank then slot", () => {
  const tied: RunnerPos[] = [
    { id: "x", positionM: 100, rank: 2, slot: 1 },
    { id: "y", positionM: 100, rank: 1, slot: 0 },
    { id: "z", positionM: 50, rank: 3, slot: 2 },
  ];
  it("same positionM: lower rank wins (leader = y)", () => {
    expect(cameraFocusPositionM(tied, null)).toBe(100);
  });
  it("up from z selects y (same posM as x, lower rank wins → y)", () => {
    // z is at 50, the ones ahead are x(100,rank2) and y(100,rank1)
    // strictly greater than 50: both x and y. Pick the one with lowest positionM strictly greater → 100.
    // Among ties at 100, pick lowest rank → y.
    expect(selectAdjacentRunner(tied, "z", "up")).toBe("y");
  });
});
