// Faction id → display name / track color. Ids come from the contract/offchain
// resolver (1–8); 0 means "no faction".
export const FACTION_NAMES: Record<number, string> = {
  1: "Crusader", 2: "Overseer", 3: "Athena", 4: "Archon",
  5: "Foxglove", 6: "Summoner", 7: "Chobo", 8: "Gigus",
};

export const FACTION_COLORS: Record<number, string> = {
  1: "#7c3aed", 2: "#1d4ed8", 3: "#0f766e", 4: "#b45309",
  5: "#15803d", 6: "#be185d", 7: "#c2410c", 8: "#4f46e5",
};

/** Returns the faction name for an id, or "" when unknown / no faction (0). */
export function factionName(id: number | null | undefined): string {
  return id != null ? FACTION_NAMES[id] ?? "" : "";
}
