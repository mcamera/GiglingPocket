export type InputIntent = "Up" | "Down" | "Left" | "Right" | "A" | "B" | "Start" | "Select";

export type ScreenId =
  | "boot" | "home" | "settings" | "coming-soon"
  | "spectator-menu" | "race-list" | "replay-list" | "live-race"
  | "roster" | "gigling-detail" | "leaderboard"
  | "player-menu" | "my-giglings" | "my-replays" | "join-race" | "claims";

export interface NavState {
  screen: ScreenId;
  /** Back-navigation history of screen ids. */
  stack: ScreenId[];
  /** Index of the focused item on the current screen. */
  focusIndex: number;
  /** Number of focusable items on the current screen (≥ 1). */
  focusCount: number;
  /** Where each focusable item leads when activated (A). Length === focusCount. */
  destinations: ScreenId[];
  /** Saved focusIndex for each screen in stack, for restoration on B-pop. */
  savedFoci: number[];
}
