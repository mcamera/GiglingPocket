import { paths } from "./endpoints";

export interface RacingApiClient {
  listRaces(signal?: AbortSignal): Promise<unknown>;
  getRace(raceId: string, signal?: AbortSignal): Promise<unknown>;
  getRaceState(raceId: string, signal?: AbortSignal): Promise<unknown>;
  getRacesByAddress(address: string, signal?: AbortSignal): Promise<unknown>;
  getPetStatsBatch(ids: string[], signal?: AbortSignal): Promise<unknown>;
  getPetProfiles(ids: string[], signal?: AbortSignal): Promise<unknown>;
  getGiglingStats(giglingId: string, signal?: AbortSignal): Promise<unknown>;
  getEloLeaderboard(signal?: AbortSignal): Promise<unknown>;
  getRaceTick(raceId: string, signal?: AbortSignal): Promise<unknown>;
  getRaceItems(raceId: string, signal?: AbortSignal): Promise<unknown>;
  getAccount(address: string, signal?: AbortSignal): Promise<unknown>;
}

async function fetchJson(url: string, signal?: AbortSignal, method = "GET"): Promise<unknown> {
  const res = await fetch(url, { signal, method, ...(method === "POST" ? { headers: { "Content-Type": "application/json" }, body: "{}" } : {}) });
  if (!res.ok) {
    let body = "";
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`HTTP ${res.status} fetching ${url} — body: ${body.slice(0, 300)}`);
  }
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
  getRacesByAddress(address: string, signal?: AbortSignal) {
    return fetchJson(paths.racesByAddress(address), signal);
  }
  getPetStatsBatch(ids: string[], signal?: AbortSignal) {
    return fetchJson(paths.petStatsBatch(ids), signal);
  }
  getPetProfiles(ids: string[], signal?: AbortSignal) {
    return fetchJson(paths.petProfiles(ids), signal);
  }
  getGiglingStats(giglingId: string, signal?: AbortSignal) {
    return fetchJson(paths.giglingStats(giglingId), signal);
  }
  getEloLeaderboard(signal?: AbortSignal) {
    return fetchJson(paths.eloLeaderboard(), signal);
  }
  getRaceTick(raceId: string, signal?: AbortSignal) {
    return fetchJson(paths.raceTick(raceId), signal, "POST");
  }
  getRaceItems(raceId: string, signal?: AbortSignal) {
    return fetchJson(paths.raceItems(raceId), signal);
  }
  getAccount(address: string, signal?: AbortSignal) {
    return fetchJson(paths.account(address), signal);
  }
}
