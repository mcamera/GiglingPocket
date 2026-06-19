import type { RacingApiClient } from "./RacingApiClient";

export interface FakeRacingApiClientOptions {
  listRaces?: unknown;
  getRace?: unknown;
  getRaceState?: unknown;
  getRosterByAddress?: unknown;
  getGiglingStats?: unknown;
  getEloLeaderboard?: unknown;
}

export class FakeRacingApiClient implements RacingApiClient {
  readonly calls: Record<string, unknown[]> = {
    listRaces: [],
    getRace: [],
    getRaceState: [],
    getRosterByAddress: [],
    getGiglingStats: [],
    getEloLeaderboard: [],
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
  async getRosterByAddress(address: string, _signal?: AbortSignal) {
    this.calls.getRosterByAddress.push(address);
    return this.fixtures.getRosterByAddress ?? [];
  }
  async getGiglingStats(giglingId: string, _signal?: AbortSignal) {
    this.calls.getGiglingStats.push(giglingId);
    return this.fixtures.getGiglingStats ?? null;
  }
  async getEloLeaderboard(_signal?: AbortSignal) {
    this.calls.getEloLeaderboard.push(undefined);
    return this.fixtures.getEloLeaderboard ?? [];
  }
}
