import type { ConnectionState, RaceSocket, RaceSocketSubscription } from "./RaceSocket";

type RaceHandlers = {
  onTick?: (raw: unknown) => void;
  onBroadcast?: (raw: unknown) => void;
  onItem?: (raw: unknown) => void;
};

type LobbyHandlers = {
  onRaceUpdated?: (raw: unknown) => void;
  onSnapshot?: (raw: unknown) => void;
};

export class FakeRaceSocket implements RaceSocket {
  private _state: ConnectionState = "connected";
  private stateListeners: Set<(s: ConnectionState) => void> = new Set();
  private raceHandlers: Map<string, RaceHandlers> = new Map();
  private lobbyHandlers: LobbyHandlers = {};

  get state(): ConnectionState {
    return this._state;
  }

  onStateChange(listener: (state: ConnectionState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  subscribeRace(raceId: string, handlers: RaceHandlers): RaceSocketSubscription {
    this.raceHandlers.set(raceId, handlers);
    return {
      unsubscribe: () => this.raceHandlers.delete(raceId),
    };
  }

  subscribeLobby(handlers: LobbyHandlers): RaceSocketSubscription {
    this.lobbyHandlers = handlers;
    return {
      unsubscribe: () => {
        this.lobbyHandlers = {};
      },
    };
  }

  /** Test helpers */

  emitTick(raceId: string, raw: unknown) {
    this.raceHandlers.get(raceId)?.onTick?.(raw);
  }

  emitBroadcast(raceId: string, raw: unknown) {
    this.raceHandlers.get(raceId)?.onBroadcast?.(raw);
  }

  emitItem(raceId: string, raw: unknown) {
    this.raceHandlers.get(raceId)?.onItem?.(raw);
  }

  emitLobbyUpdate(raw: unknown) {
    this.lobbyHandlers.onRaceUpdated?.(raw);
  }

  emitLobbySnapshot(raw: unknown) {
    this.lobbyHandlers.onSnapshot?.(raw);
  }

  setConnectionState(s: ConnectionState) {
    this._state = s;
    this.stateListeners.forEach((l) => l(s));
  }
}
