import { paths } from "./endpoints";

export interface RacingApiClient {
  listRaces(signal?: AbortSignal): Promise<unknown>;
  getRace(raceId: string, signal?: AbortSignal): Promise<unknown>;
  getRaceState(raceId: string, signal?: AbortSignal): Promise<unknown>;
  getRosterByAddress(address: string, signal?: AbortSignal): Promise<unknown>;
  getGiglingStats(giglingId: string, signal?: AbortSignal): Promise<unknown>;
  getEloLeaderboard(signal?: AbortSignal): Promise<unknown>;
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

export class HttpRacingApiClient implements RacingApiClient {
  listRaces(signal?: AbortSignal) {
    return fetchJson(paths.races(), signal);
  }
  getRace(raceId: string, signal?: AbortSignal) {
    return fetchJson(paths.race(raceId), signal);
  }
  getRaceState(raceId: string, signal?: AbortSignal) {
    return fetchJson(paths.raceState(raceId), signal);
  }
  getRosterByAddress(address: string, signal?: AbortSignal) {
    return fetchJson(paths.rosterByAddress(address), signal);
  }
  getGiglingStats(giglingId: string, signal?: AbortSignal) {
    return fetchJson(paths.giglingStats(giglingId), signal);
  }
  getEloLeaderboard(signal?: AbortSignal) {
    return fetchJson(paths.eloLeaderboard(), signal);
  }
}
