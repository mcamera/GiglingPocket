import { describe, expect, it } from "vitest";
import { cycleTheme, THEME_CYCLE, PRE_HYDRATION_SCRIPT } from "../../src/lib/theme/theme";
import { FakePreferenceStore } from "../../src/lib/prefs/FakePreferenceStore";

describe("theme default", () => {
  it("a fresh store defaults to the gbc skin", () => {
    expect(new FakePreferenceStore().read().theme).toBe("gbc");
  });
});

describe("cycleTheme", () => {
  it("cycles gbc -> 16bit -> dmg -> gbc", () => {
    expect(cycleTheme("gbc")).toBe("16bit");
    expect(cycleTheme("16bit")).toBe("dmg");
    expect(cycleTheme("dmg")).toBe("gbc");
  });

  it("returns to the start after a full lap", () => {
    let t = THEME_CYCLE[0];
    for (let i = 0; i < THEME_CYCLE.length; i++) t = cycleTheme(t);
    expect(t).toBe(THEME_CYCLE[0]);
  });

  it("starts the cycle from gbc for an unknown current value", () => {
    // @ts-expect-error — exercising the defensive unknown-value path
    expect(cycleTheme("snes")).toBe("gbc");
  });
});

describe("PRE_HYDRATION_SCRIPT", () => {
  it("defaults to gbc and accepts all three themes (no flash)", () => {
    expect(PRE_HYDRATION_SCRIPT).toContain("var theme = 'gbc'");
    expect(PRE_HYDRATION_SCRIPT).toContain("'gbc'");
    expect(PRE_HYDRATION_SCRIPT).toContain("'16bit'");
    expect(PRE_HYDRATION_SCRIPT).toContain("'dmg'");
    expect(PRE_HYDRATION_SCRIPT).toContain("setAttribute('data-theme', theme)");
  });
});
