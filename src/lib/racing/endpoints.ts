export const RACING_BASE = "https://gigaverse.io/api/racing";
// Full gigling profiles (name, rarity, faction, stats, ELO) — public, no auth
export const RACING_PROFILES_BASE = "https://www.giglingracing.com/api/racing";
// Gigaverse account (player) — public; carries primaryUsername for a wallet address
export const GIGAVERSE_BASE = "https://gigaverse.io/api";

export const paths = {
  races: () => `${RACING_BASE}/races`,
  race: (id: string) => `${RACING_BASE}/race/${encodeURIComponent(id)}`,
  raceState: (id: string) => `${RACING_BASE}/race-state?raceId=${encodeURIComponent(id)}`,
  // Step 1: race history for an address — used to extract petIds
  racesByAddress: (addr: string) => `${RACING_BASE}/races/${encodeURIComponent(addr)}`,
  // Step 2: batch pet stats by ids (no auth required)
  petStatsBatch: (ids: string[]) => `${RACING_BASE}/pets/stats?ids=${ids.map(encodeURIComponent).join(",")}`,
  giglingStats: (id: string) => `${RACING_BASE}/pets/${id}/stats`,
  // limit defaults to 25 server-side; request the top 100 for a fuller board
  eloLeaderboard: () => `${RACING_BASE}/leaderboard/elo?limit=100`,
  // Full gigling profiles with name/rarity/faction/stats/ELO
  petProfiles: (ids: string[]) => `${RACING_PROFILES_BASE}/pets?ids=${ids.map(encodeURIComponent).join(",")}`,
  // POST — returns full tick history (positions, ranks, segments) for race replay
  raceTick: (id: string) => `${RACING_BASE}/race/${encodeURIComponent(id)}/tick`,
  // GET — available items (butterflies/dungs) for the current player in this race
  raceItems: (id: string) => `${RACING_BASE}/race/${encodeURIComponent(id)}/items`,
  // GET — account profile for a wallet address (primaryUsername, noob, etc.)
  account: (addr: string) => `${GIGAVERSE_BASE}/account/${encodeURIComponent(addr)}`,
};
