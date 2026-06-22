import type { ScreenId } from "../nav/intents";

export interface MenuEntry {
  id: string;
  label: string;
  state: "available" | "coming-soon";
  destination: ScreenId;
}

export const MENU_ENTRIES: MenuEntry[] = [
  {
    id: "spectator",
    label: "Spectator",
    state: "available",
    destination: "spectator-menu",
  },
  {
    id: "player",
    label: "Player",
    state: "available",
    destination: "player-menu",
  },
  {
    id: "settings",
    label: "Settings",
    state: "available",
    destination: "settings",
  },
];
