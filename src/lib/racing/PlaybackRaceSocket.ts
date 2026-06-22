import type { ConnectionState, RaceSocket, RaceSocketSubscription } from "./RaceSocket";

const NOOP_SUB: RaceSocketSubscription = { unsubscribe: () => {} };

export class PlaybackRaceSocket implements RaceSocket {
  readonly state: ConnectionState = "connected";

  onStateChange(_listener: (state: ConnectionState) => void): () => void {
    return () => {};
  }

  subscribeRace(_raceId: string, _handlers: unknown): RaceSocketSubscription {
    return NOOP_SUB;
  }

  subscribeLobby(_handlers: unknown): RaceSocketSubscription {
    return NOOP_SUB;
  }
}
