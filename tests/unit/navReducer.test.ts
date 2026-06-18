import { describe, expect, it } from "vitest";
import { navReducer } from "../../src/lib/nav/navReducer";
import type { NavState } from "../../src/lib/nav/intents";

function makeState(overrides: Partial<NavState> = {}): NavState {
  return {
    screen: "home",
    stack: [],
    focusIndex: 0,
    focusCount: 3,
    destinations: ["coming-soon", "coming-soon", "settings"],
    savedFoci: [],
    ...overrides,
  };
}

describe("navReducer — movement", () => {
  it("Down increments focusIndex", () => {
    const s = navReducer(makeState({ focusIndex: 0 }), "Down");
    expect(s.focusIndex).toBe(1);
  });

  it("Up decrements focusIndex", () => {
    const s = navReducer(makeState({ focusIndex: 2 }), "Up");
    expect(s.focusIndex).toBe(1);
  });

  it("clamps at top — Up on 0 stays 0", () => {
    const s = navReducer(makeState({ focusIndex: 0 }), "Up");
    expect(s.focusIndex).toBe(0);
  });

  it("clamps at bottom — Down on last stays last", () => {
    const s = navReducer(makeState({ focusIndex: 2, focusCount: 3 }), "Down");
    expect(s.focusIndex).toBe(2);
  });

  it("Left behaves like Up", () => {
    const s = navReducer(makeState({ focusIndex: 1 }), "Left");
    expect(s.focusIndex).toBe(0);
  });

  it("Right behaves like Down", () => {
    const s = navReducer(makeState({ focusIndex: 1 }), "Right");
    expect(s.focusIndex).toBe(2);
  });
});

describe("navReducer — A (activate)", () => {
  it("A pushes the focused destination onto stack", () => {
    const s = navReducer(makeState({ focusIndex: 2 }), "A");
    expect(s.screen).toBe("settings");
    expect(s.stack).toContain("home");
  });

  it("A resets focusIndex to 0 on new screen", () => {
    const s = navReducer(makeState({ focusIndex: 2 }), "A");
    expect(s.focusIndex).toBe(0);
  });

  it("A saves the previous focusIndex for restoration", () => {
    const s = navReducer(makeState({ focusIndex: 2 }), "A");
    expect(s.savedFoci).toContain(2);
  });

  it("A is no-op when destinations list is empty", () => {
    const state = makeState({ destinations: [] });
    const s = navReducer(state, "A");
    expect(s).toEqual(state);
  });
});

describe("navReducer — B (back)", () => {
  it("B is no-op on home (empty stack)", () => {
    const state = makeState({ screen: "home", stack: [] });
    const s = navReducer(state, "B");
    expect(s).toEqual(state);
  });

  it("B pops screen from stack", () => {
    const state = makeState({
      screen: "settings",
      stack: ["home"],
      savedFoci: [1],
    });
    const s = navReducer(state, "B");
    expect(s.screen).toBe("home");
    expect(s.stack).toHaveLength(0);
  });

  it("B restores saved focusIndex from previous screen", () => {
    const state = makeState({
      screen: "settings",
      stack: ["home"],
      savedFoci: [2],
    });
    const s = navReducer(state, "B");
    expect(s.focusIndex).toBe(2);
  });
});

describe("navReducer — Start", () => {
  it("Start pushes settings screen", () => {
    const s = navReducer(makeState({ screen: "home" }), "Start");
    expect(s.screen).toBe("settings");
  });

  it("Start is no-op when already on settings", () => {
    const state = makeState({ screen: "settings", stack: ["home"] });
    const s = navReducer(state, "Start");
    expect(s).toEqual(state);
  });
});

describe("navReducer — Select", () => {
  it("Select leaves state unchanged", () => {
    const state = makeState();
    const s = navReducer(state, "Select");
    expect(s).toEqual(state);
  });
});
