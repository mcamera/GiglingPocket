import { phaseToStatus } from "./phase";
import type {
  Gigling,
  GiglingSummary,
  GiglingStats,
  ItemEvent,
  Race,
  RaceParticipant,
  RaceResult,
  Rarity,
  Standing,
  Trait,
} from "./types";

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function num(v: unknown, fallback = 0): number {
  return typeof v === "number" ? v : fallback;
}

function shortId(id: string): string {
  return id.length > 6 ? `…${id.slice(-5)}` : id;
}

const VALID_RARITIES = new Set<string>(["uncommon", "rare", "epic", "legendary", "giga"]);

function toRarity(v: unknown): Rarity {
  const s = str(v).toLowerCase();
  return VALID_RARITIES.has(s) ? (s as Rarity) : "uncommon";
}

function toTrait(raw: unknown): Trait | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const stars = num(r.stars ?? r.star_count, 1);
  return {
    name: str(r.name ?? r.trait_name, "Unknown"),
    stars: ([1, 2, 3].includes(stars) ? stars : 1) as 1 | 2 | 3,
  };
}

function toStats(raw: unknown): GiglingStats {
  if (!raw || typeof raw !== "object") return { start: 0, speed: 0, stamina: 0, finish: 0 };
  const r = raw as Record<string, unknown>;
  return {
    start: num(r.start ?? r.Start),
    speed: num(r.speed ?? r.Speed),
    stamina: num(r.stamina ?? r.Stamina),
    finish: num(r.finish ?? r.Finish),
  };
}

function strOrNumId(v: unknown): string | null {
  if (typeof v === "string" && v) return v;
  if (typeof v === "number" && !Number.isNaN(v)) return String(v);
  return null;
}

export function toGiglingSummary(raw: unknown): GiglingSummary {
  if (!raw || typeof raw !== "object") {
    return { id: "unknown", name: "Unknown", rarity: "uncommon", faction: "" };
  }
  const r = raw as Record<string, unknown>;
  const id =
    strOrNumId(r.id) ??
    strOrNumId(r.pet_id) ??
    strOrNumId(r.petId) ??
    strOrNumId(r.tokenId) ??
    "unknown";
  return {
    id,
    name: str(r.name ?? r.petName, `Gigling #${id}`),
    rarity: toRarity(r.rarity ?? r.rarityTier),
    faction: str(r.faction ?? r.factionName),
  };
}

export function toGigling(raw: unknown): Gigling {
  if (!raw || typeof raw !== "object") {
    return {
      ...toGiglingSummary(raw),
      stats: { start: 0, speed: 0, stamina: 0, finish: 0 },
      gender: "",
      trackPreference: null,
      traits: [],
      elo: null,
      ownerAddress: null,
    };
  }
  const r = raw as Record<string, unknown>;
  const rawTraits = (r.traits ?? r.attributes) as unknown[] | undefined;
  const traits = Array.isArray(rawTraits)
    ? rawTraits.map(toTrait).filter((t): t is Trait => t !== null)
    : [];
  return {
    ...toGiglingSummary(raw),
    stats: toStats(r.stats ?? r.baseStats ?? raw),
    gender: str(r.gender),
    trackPreference: r.trackPreference != null ? str(r.trackPreference) : null,
    traits,
    elo: typeof r.elo === "number" ? r.elo : null,
    ownerAddress: r.ownerAddress != null ? str(r.ownerAddress) : null,
  };
}

function toParticipant(raw: unknown, index: number): RaceParticipant {
  if (!raw || typeof raw !== "object") {
    return { gigling: toGiglingSummary(null), position: index + 1, phaseProgress: 0, isLeading: false };
  }
  const r = raw as Record<string, unknown>;
  const position = num(r.position ?? r.currentPosition, index + 1);
  return {
    gigling: toGiglingSummary(r.pet ?? r.gigling ?? r.participant ?? raw),
    position,
    phaseProgress: Math.min(1, Math.max(0, num(r.phaseProgress ?? r.progress))),
    isLeading: position === 1,
  };
}

function toStanding(raw: unknown, index: number): Standing {
  if (!raw || typeof raw !== "object") {
    return { rank: index + 1, gigling: toGiglingSummary(null) };
  }
  const r = raw as Record<string, unknown>;
  return {
    rank: num(r.rank ?? r.position, index + 1),
    gigling: toGiglingSummary(r.pet ?? r.gigling ?? raw),
  };
}

function toRaceResult(raw: unknown): RaceResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const rawStandings = r.standings ?? r.results ?? r.finishOrder;
  if (!Array.isArray(rawStandings)) return null;
  return { standings: rawStandings.map(toStanding) };
}

export function toRace(raw: unknown): Race {
  if (!raw || typeof raw !== "object") {
    return { id: "unknown", status: "idle", participants: [], participantCount: 0, startedAt: null, resolvedAt: null, result: null };
  }
  const r = raw as Record<string, unknown>;
  const id = str(r.id ?? r.raceId, "unknown");
  const phaseCode = num(r.phase ?? r.status ?? r.racePhase);
  const rawParticipants = (r.participants ?? r.entries ?? r.pets ?? r.racers) as unknown[] | undefined;
  const participants = Array.isArray(rawParticipants) ? rawParticipants.map(toParticipant) : [];
  return {
    id,
    status: phaseToStatus(phaseCode),
    participants,
    participantCount: participants.length || num(r.participantCount ?? r.playerCount ?? r.petCount),
    startedAt: typeof r.startedAt === "number" ? r.startedAt : null,
    resolvedAt: typeof r.resolvedAt === "number" ? r.resolvedAt : null,
    result: toRaceResult(r.result ?? r.outcome),
    entryFeeWei: r.entryFee != null ? BigInt(String(r.entryFee)) : undefined,
    fieldSize: typeof r.fieldSize === "number" ? r.fieldSize : undefined,
    payoutBps: Array.isArray(r.payoutBps)
      ? (r.payoutBps as unknown[]).map((v) => num(v))
      : undefined,
    protocolFeeBps: typeof r.protocolFeeBps === "number" ? r.protocolFeeBps : undefined,
    creatorFeeBps: typeof r.creatorFeeBps === "number" ? r.creatorFeeBps : undefined,
    isPrivate: typeof r.isPrivate === "boolean" ? r.isPrivate : undefined,
  };
}

export function toItemEvent(raw: unknown): ItemEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sourceId = str(r.petId ?? r.sourceId ?? r.sourcePetId ?? r.fromPetId);
  if (!sourceId) return null;
  const targetId = r.targetId != null ? str(r.targetId ?? r.targetPetId) : null;
  return {
    id: str(r.id ?? r.eventId, `${sourceId}-${Date.now()}`),
    kind: targetId ? "sabotage" : "boost",
    itemName: str(r.itemName ?? r.item ?? r.name, "Item"),
    sourceGiglingId: sourceId,
    targetGiglingId: targetId || null,
    at: typeof r.timestamp === "number" ? r.timestamp : Date.now(),
  };
}
