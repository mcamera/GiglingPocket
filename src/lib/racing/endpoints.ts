export const RACING_BASE = "https://gigaverse.io/api/racing";

export const paths = {
  races: () => `${RACING_BASE}/races`,
  race: (id: string) => `${RACING_BASE}/race/${encodeURIComponent(id)}`,
  raceState: (id: string) => `${RACING_BASE}/race-state?raceId=${encodeURIComponent(id)}`,
  // T031 spike will confirm which endpoint owns address-based roster; candidates below:
  rosterByAddress: (addr: string) => `${RACING_BASE}/races/${encodeURIComponent(addr)}`,
  giglingStats: (id: string) => `${RACING_BASE}/pets/${id}/stats`,
  eloLeaderboard: () => `${RACING_BASE}/leaderboard/elo`,
};
