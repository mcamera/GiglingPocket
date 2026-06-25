import { describe, expect, it } from "vitest";
import { musicContextFor } from "../../src/lib/sound/musicContext";
import type { ScreenId } from "../../src/lib/nav/intents";

const MENU_SCREENS: ScreenId[] = [
  "home", "settings", "coming-soon",
  "spectator-menu", "race-list", "replay-list",
  "roster", "gigling-detail", "leaderboard",
  "player-menu", "my-giglings", "claims",
];

describe("musicContextFor", () => {
  it("returns null for boot screen", () => {
    expect(musicContextFor("boot", "racing")).toBeNull();
    expect(musicContextFor("boot", "standings")).toBeNull();
    expect(musicContextFor("boot", "menu")).toBeNull();
  });

  it("returns 'race' for live-race + racing phase", () => {
    expect(musicContextFor("live-race", "racing")).toBe("race");
  });

  it("returns 'final-standings' for live-race + standings phase", () => {
    expect(musicContextFor("live-race", "standings")).toBe("final-standings");
  });

  it("returns 'menu' for live-race + menu phase (lobby / loading)", () => {
    expect(musicContextFor("live-race", "menu")).toBe("menu");
  });

  it("follows race phase for join-race (inline live lobby/scene)", () => {
    expect(musicContextFor("join-race", "racing")).toBe("race");
    expect(musicContextFor("join-race", "standings")).toBe("final-standings");
    expect(musicContextFor("join-race", "menu")).toBe("menu");
  });

  it.each(MENU_SCREENS)("returns 'menu' for %s", (screen) => {
    expect(musicContextFor(screen, "racing")).toBe("menu");
    expect(musicContextFor(screen, "standings")).toBe("menu");
    expect(musicContextFor(screen, "menu")).toBe("menu");
  });
});
