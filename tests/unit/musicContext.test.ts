import { describe, expect, it } from "vitest";
import { musicContextFor } from "../../src/lib/sound/musicContext";
import type { ScreenId } from "../../src/lib/nav/intents";

const MENU_SCREENS: ScreenId[] = [
  "home", "settings", "coming-soon",
  "spectator-menu", "race-list", "replay-list",
  "roster", "gigling-detail", "leaderboard",
  "player-menu", "my-giglings", "join-race", "claims",
];

describe("musicContextFor", () => {
  it("returns null for boot screen", () => {
    expect(musicContextFor("boot", "racing")).toBeNull();
    expect(musicContextFor("boot", "standings")).toBeNull();
  });

  it("returns 'race' for live-race + racing phase", () => {
    expect(musicContextFor("live-race", "racing")).toBe("race");
  });

  it("returns 'final-standings' for live-race + standings phase", () => {
    expect(musicContextFor("live-race", "standings")).toBe("final-standings");
  });

  it.each(MENU_SCREENS)("returns 'menu' for %s", (screen) => {
    expect(musicContextFor(screen, "racing")).toBe("menu");
    expect(musicContextFor(screen, "standings")).toBe("menu");
  });
});
