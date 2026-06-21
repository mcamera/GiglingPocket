import type { RacingApiClient } from "./RacingApiClient";

export interface PlaybackSession {
  polls: unknown[];
  lastTickFetch: unknown;
}

export class PlaybackRacingApiClient implements RacingApiClient {
  private polls: unknown[];
  private lastTickFetch: unknown;
  private pollIndex = 0;

  constructor(session: PlaybackSession) {
    this.polls = session.polls;
    this.lastTickFetch = session.lastTickFetch;
  }

  async getRace(_raceId: string): Promise<unknown> {
    const poll = this.polls[Math.min(this.pollIndex, this.polls.length - 1)];
    if (this.pollIndex < this.polls.length - 1) this.pollIndex++;
    return poll;
  }

  async getRaceTick(_raceId: string): Promise<unknown> {
    return this.lastTickFetch;
  }

  async listRaces(): Promise<unknown> { return { races: [] }; }
  async getRaceState(): Promise<unknown> { return {}; }
  async getRacesByAddress(): Promise<unknown> { return { races: [] }; }
  async getPetStatsBatch(): Promise<unknown> { return { pets: [] }; }
  async getPetProfiles(): Promise<unknown> { return { pets: [] }; }
  async getGiglingStats(): Promise<unknown> { return {}; }
  async getEloLeaderboard(): Promise<unknown> { return { rankings: [] }; }
  async getRaceItems(): Promise<unknown> { return { items: [] }; }
}
