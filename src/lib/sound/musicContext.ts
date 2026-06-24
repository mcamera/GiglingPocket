import type { ScreenId } from "../nav/intents";

export type MusicTrackId = "menu" | "race" | "final-standings";
/** "menu" = lobby / loading (keep menu track); "racing" = race playing; "standings" = results */
export type RacePhase = "menu" | "racing" | "standings";

export const MUSIC_TRACK_FILES: Record<MusicTrackId, string> = {
  "menu": "/music/menu.mp3",
  "race": "/music/race.mp3",
  "final-standings": "/music/final-standings.mp3",
};

export function musicContextFor(screen: ScreenId, racePhase: RacePhase): MusicTrackId | null {
  if (screen === "boot") return null;
  if (screen === "live-race") {
    if (racePhase === "standings") return "final-standings";
    if (racePhase === "racing")   return "race";
    return "menu"; // lobby or loading
  }
  return "menu";
}
