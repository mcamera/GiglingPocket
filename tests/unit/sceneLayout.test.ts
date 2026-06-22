import { describe, expect, it } from "vitest";
import { laneLayout } from "../../src/lib/racing/scene/layout";

describe("laneLayout", () => {
  const band = 200;

  it("fieldSize=2: larger spacing and scale than fieldSize=8", () => {
    const two = laneLayout(2, band);
    const eight = laneLayout(8, band);
    expect(two.spacingPx).toBeGreaterThan(eight.spacingPx);
    expect(two.spriteScale).toBeGreaterThan(eight.spriteScale);
  });

  it("monotonic spacing decreases as fieldSize grows from 2 to 8", () => {
    const sizes = [2, 3, 4, 5, 6, 7, 8];
    const spacings = sizes.map((s) => laneLayout(s, band).spacingPx);
    for (let i = 1; i < spacings.length; i++) {
      expect(spacings[i]).toBeLessThanOrEqual(spacings[i - 1]);
    }
  });

  it("monotonic scale decreases as fieldSize grows from 2 to 8", () => {
    const sizes = [2, 3, 4, 5, 6, 7, 8];
    const scales = sizes.map((s) => laneLayout(s, band).spriteScale);
    for (let i = 1; i < scales.length; i++) {
      expect(scales[i]).toBeLessThanOrEqual(scales[i - 1]);
    }
  });

  it("clamps fieldSize below 2 (treats as 2)", () => {
    expect(laneLayout(1, band)).toEqual(laneLayout(2, band));
  });

  it("clamps fieldSize above 8 (treats as 8)", () => {
    expect(laneLayout(10, band)).toEqual(laneLayout(8, band));
  });

  it("spriteScale is positive", () => {
    expect(laneLayout(2, band).spriteScale).toBeGreaterThan(0);
    expect(laneLayout(8, band).spriteScale).toBeGreaterThan(0);
  });

  it("spacingPx is positive", () => {
    expect(laneLayout(2, band).spacingPx).toBeGreaterThan(0);
    expect(laneLayout(8, band).spacingPx).toBeGreaterThan(0);
  });
});
