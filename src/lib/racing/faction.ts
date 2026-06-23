// Faction id → display name / track color. Ids come from the contract/offchain
// resolver (1–8); 0 means "no faction".
export const FACTION_NAMES: Record<number, string> = {
  1: "Crusader", 2: "Overseer", 3: "Athena", 4: "Archon",
  5: "Foxglove", 6: "Summoner", 7: "Chobo", 8: "Gigus",
};

// Canonical Gigaverse faction colors.
export const FACTION_COLORS: Record<number, string> = {
  1: "#FA4D4D", 2: "#EB8575", 3: "#CC86CB", 4: "#88FFEB",
  5: "#78FD95", 6: "#FFC833", 7: "#FFFFFF", 8: "#AB5EBE",
};

/** Returns the faction name for an id, or "" when unknown / no faction (0). */
export function factionName(id: number | null | undefined): string {
  return id != null ? FACTION_NAMES[id] ?? "" : "";
}
