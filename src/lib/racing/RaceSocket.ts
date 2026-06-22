import Pusher from "pusher-js";

export type ConnectionState = "connecting" | "connected" | "reconnecting" | "disconnected";

export interface RaceSocketSubscription {
  unsubscribe(): void;
}

export interface RaceSocket {
  readonly state: ConnectionState;
  onStateChange(listener: (state: ConnectionState) => void): () => void;
  subscribeRace(
    raceId: string,
    handlers: {
      onTick?: (raw: unknown) => void;
      onBroadcast?: (raw: unknown) => void;
      onItem?: (raw: unknown) => void;
      onAnyEvent?: (event: string, raw: unknown) => void;
    },
  ): RaceSocketSubscription;
  subscribeLobby(handlers: {
    onRaceUpdated?: (raw: unknown) => void;
    onSnapshot?: (raw: unknown) => void;
  }): RaceSocketSubscription;
}

const PUSHER_KEY = process.env.NEXT_PUBLIC_GIGASOCKET_KEY ?? "";
const PUSHER_HOST = process.env.NEXT_PUBLIC_GIGASOCKET_HOST ?? "ws.pusherapp.com";
const PUSHER_CLUSTER = process.env.NEXT_PUBLIC_GIGASOCKET_CLUSTER ?? "mt1";

function pusherStateToConnectionState(s: string): ConnectionState {
  if (s === "connected") return "connected";
  if (s === "connecting" || s === "initialized") return "connecting";
  if (s === "unavailable" || s === "failed") return "disconnected";
  return "reconnecting";
}

export class GigaSocketRaceSocket implements RaceSocket {
  private pusher: Pusher;
  private _state: ConnectionState = "connecting";
  private stateListeners: Set<(s: ConnectionState) => void> = new Set();

  constructor() {
    this.pusher = new Pusher(PUSHER_KEY, {
      wsHost: PUSHER_HOST,
      cluster: PUSHER_CLUSTER,
      forceTLS: true,
      enabledTransports: ["ws", "wss"],
    });
    this.pusher.connection.bind("state_change", ({ current }: { current: string }) => {
      this._state = pusherStateToConnectionState(current);
      this.stateListeners.forEach((l) => l(this._state));
    });
  }

  get state(): ConnectionState {
    return this._state;
  }

  onStateChange(listener: (state: ConnectionState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  subscribeRace(
    raceId: string,
    handlers: {
      onTick?: (raw: unknown) => void;
      onBroadcast?: (raw: unknown) => void;
      onItem?: (raw: unknown) => void;
      onAnyEvent?: (event: string, raw: unknown) => void;
    },
  ): RaceSocketSubscription {
    const channel = this.pusher.subscribe(`race-${raceId}`);
    if (handlers.onTick) channel.bind("tick-advanced", handlers.onTick);
    if (handlers.onBroadcast) channel.bind("race-broadcast", handlers.onBroadcast);
    if (handlers.onItem) channel.bind("item-submitted", handlers.onItem);
    if (handlers.onAnyEvent) channel.bind_global(handlers.onAnyEvent);
    return {
      unsubscribe() {
        channel.unbind_all();
        channel.pusher.unsubscribe(`race-${raceId}`);
      },
    };
  }

  subscribeLobby(handlers: {
    onRaceUpdated?: (raw: unknown) => void;
    onSnapshot?: (raw: unknown) => void;
  }): RaceSocketSubscription {
    const channel = this.pusher.subscribe("racing.lobby");
    if (handlers.onRaceUpdated) channel.bind("race-updated", handlers.onRaceUpdated);
    if (handlers.onSnapshot) channel.bind("lobby-snapshot", handlers.onSnapshot);
    return {
      unsubscribe() {
        channel.unbind_all();
        channel.pusher.unsubscribe("racing.lobby");
      },
    };
  }
}
