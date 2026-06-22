import type { RacingApiClient } from "./RacingApiClient";

export interface FakeRacingApiClientOptions {
  listRaces?: unknown;
  getRace?: unknown;
  getRaceState?: unknown;
  getRacesByAddress?: unknown;
  getPetStatsBatch?: unknown;
  getPetProfiles?: unknown;
  getGiglingStats?: unknown;
  getEloLeaderboard?: unknown;
  getRaceTick?: unknown;
  getRaceItems?: unknown;
  getAccount?: unknown;
}

export class FakeRacingApiClient implements RacingApiClient {
  readonly calls: Record<string, unknown[]> = {
    listRaces: [],
    getRace: [],
    getRaceState: [],
    getRacesByAddress: [],
    getPetStatsBatch: [],
    getPetProfiles: [],
    getGiglingStats: [],
    getEloLeaderboard: [],
    getRaceTick: [],
    getRaceItems: [],
    getAccount: [],
  };

  constructor(private fixtures: FakeRacingApiClientOptions = {}) {}

  async listRaces(_signal?: AbortSignal) {
    this.calls.listRaces.push(undefined);
    return this.fixtures.listRaces ?? [];
  }
  async getRace(raceId: string, _signal?: AbortSignal) {
    this.calls.getRace.push(raceId);
    return this.fixtures.getRace ?? null;
  }
  async getRaceState(raceId: string, _signal?: AbortSignal) {
    this.calls.getRaceState.push(raceId);
    return this.fixtures.getRaceState ?? null;
  }
  async getRacesByAddress(address: string, _signal?: AbortSignal) {
    this.calls.getRacesByAddress.push(address);
    return this.fixtures.getRacesByAddress ?? [];
  }
  async getPetStatsBatch(ids: string[], _signal?: AbortSignal) {
    this.calls.getPetStatsBatch.push(ids);
    return this.fixtures.getPetStatsBatch ?? [];
  }
  async getPetProfiles(ids: string[], _signal?: AbortSignal) {
    this.calls.getPetProfiles.push(ids);
    return this.fixtures.getPetProfiles ?? { success: true, pets: [] };
  }
  async getGiglingStats(giglingId: string, _signal?: AbortSignal) {
    this.calls.getGiglingStats.push(giglingId);
    return this.fixtures.getGiglingStats ?? null;
  }
  async getEloLeaderboard(_signal?: AbortSignal) {
    this.calls.getEloLeaderboard.push(undefined);
    return this.fixtures.getEloLeaderboard ?? [];
  }
  async getRaceTick(raceId: string, _signal?: AbortSignal) {
    this.calls.getRaceTick.push(raceId);
    return this.fixtures.getRaceTick ?? null;
  }
  async getRaceItems(raceId: string, _signal?: AbortSignal) {
    this.calls.getRaceItems.push(raceId);
    return this.fixtures.getRaceItems ?? { success: true, items: [], allowedItems: [] };
  }
  async getAccount(address: string, _signal?: AbortSignal) {
    this.calls.getAccount.push(address);
    return this.fixtures.getAccount ?? {};
  }
}
