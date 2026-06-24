import type { ScreenId } from "../nav/intents";

export type MusicTrackId = "menu" | "race" | "final-standings";
export type RacePhase = "racing" | "standings";

export const MUSIC_TRACK_FILES: Record<MusicTrackId, string> = {
  "menu": "/music/menu.mp3",
  "race": "/music/race.mp3",
  "final-standings": "/music/final-standings.mp3",
};

export function musicContextFor(screen: ScreenId, racePhase: RacePhase): MusicTrackId | null {
  if (screen === "boot") return null;
  if (screen === "live-race") {
    return racePhase === "standings" ? "final-standings" : "race";
  }
  return "menu";
}
