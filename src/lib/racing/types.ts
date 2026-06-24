import type { RaceStatus } from "./phase";

export type Rarity = "uncommon" | "rare" | "epic" | "legendary" | "relic" | "giga";

export interface Trait {
  name: string;
  stars: 1 | 2 | 3;
}

export interface GiglingStats {
  start: number;
  speed: number;
  stamina: number;
  finish: number;
}

export interface GiglingSummary {
  id: string;
  name: string;
  rarity: Rarity;
  faction: string;
  /** Owner wallet address, when the source carries it (race entries, profiles). */
  ownerAddress?: string | null;
}

export interface StatRange {
  min: number;
  max: number;
}

export interface GiglingRanges {
  start: StatRange;
  speed: StatRange;
  stamina: StatRange;
  finish: StatRange;
}

export interface Gigling extends GiglingSummary {
  /** revealsPerStat values (0–10 scale matching the in-game display) */
  stats: GiglingStats;
  /** Race-time performance bounds from racePublic (e.g. startRange min–max) */
  ranges: GiglingRanges | null;
  hatched: boolean;
  imgUrl: string | null;
  gender: string;
  trackPreference: string | null;
  traits: Trait[];
  elo: number | null;
  ownerAddress: string | null;
}

export interface RaceParticipant {
  gigling: GiglingSummary;
  position: number;
  phaseProgress: number;
  isLeading: boolean;
}

export interface Standing {
  rank: number;
  gigling: GiglingSummary;
  /** Total race time in seconds (finishedAtTick × secondsPerTick). Absent when timing unavailable. */
  finishSeconds?: number;
  /** Seconds behind the 1st-place finisher (≥ 0). Absent when timing unavailable. */
  gapToWinnerSeconds?: number;
}

export interface RaceResult {
  standings: Standing[];
}

export interface Race {
  id: string;
  name: string | null;
  status: RaceStatus;
  participants: RaceParticipant[];
  participantCount: number;
  startedAt: number | null;
  resolvedAt: number | null;
  result: RaceResult | null;
  // Player-mode join fields (populated from REST API when available)
  entryFeeWei?: bigint;
  poolWei?: bigint;
  fieldSize?: number;
  trackLength?: number;
  raceTemp?: string;
  payoutBps?: readonly number[];
  protocolFeeBps?: number;
  creatorFeeBps?: number;
  isPrivate?: boolean;
}

export interface TrackSegment {
  startM: number;
  endM: number;
  factionId: number;
}

export interface AnimParticipant {
  id: string;
  slot: number; // fixed lane order (index in raceResult.pets[])
  positionM: number;
  progress: number; // 0-1
  rank: number;
  speedMultiplier: number;
  finished: boolean;
  color?: string;
  factionId?: number;
}

export interface RaceAnimState {
  participants: AnimParticipant[];
  segments: TrackSegment[];
  trackLengthM: number;
  tick: number;
  totalTicks: number;
  done: boolean;
}

export interface PreRaceState {
  pets: Array<{ id: string; slot: number; color?: string }>;
  segments: TrackSegment[];
  trackLengthM: number;
}

export interface ItemEvent {
  id: string;
  kind: "boost" | "sabotage";
  itemName: string;
  sourceGiglingId: string;
  targetGiglingId: string | null;
  at: number;
}

export interface LeaderboardRow {
  rank: number;
  gigling: GiglingSummary;
  elo: number;
  giglingId: string;
  /** Owner's Gigaverse username (from the leaderboard entry's ownerSummary), if any. */
  username?: string | null;
}

export interface Roster {
  address: string;
  giglings: Gigling[];
  state: "loading" | "ready" | "empty" | "invalid" | "error";
}
