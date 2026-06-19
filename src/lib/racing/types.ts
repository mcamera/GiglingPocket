import type { RaceStatus } from "./phase";

export type Rarity = "uncommon" | "rare" | "epic" | "legendary" | "giga";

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
}

export interface Gigling extends GiglingSummary {
  stats: GiglingStats;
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
}

export interface RaceResult {
  standings: Standing[];
}

export interface Race {
  id: string;
  status: RaceStatus;
  participants: RaceParticipant[];
  participantCount: number;
  startedAt: number | null;
  resolvedAt: number | null;
  result: RaceResult | null;
  // Player-mode join fields (populated from REST API when available)
  entryFeeWei?: bigint;
  fieldSize?: number;
  payoutBps?: readonly number[];
  protocolFeeBps?: number;
  creatorFeeBps?: number;
  isPrivate?: boolean;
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
}

export interface Roster {
  address: string;
  giglings: Gigling[];
  state: "loading" | "ready" | "empty" | "invalid" | "error";
}
