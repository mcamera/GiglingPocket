import { phaseToStatus } from "./phase";

// From gigaverse.io JS bundle: entry fee tiers and distance presets used to build race display names
const FEE_PRESETS: { label: string; wei: bigint }[] = [
  { label: "Scouting",     wei: 0n },
  { label: "Amateur",      wei: 500_000_000_000_000n },
  { label: "Semi-Pro",     wei: 2_500_000_000_000_000n },
  { label: "Professional", wei: 5_000_000_000_000_000n },
  { label: "Elite",        wei: 12_500_000_000_000_000n },
  { label: "Championship", wei: 37_500_000_000_000_000n },
  { label: "Gigaversal",   wei: 125_000_000_000_000_000n },
];

const DISTANCE_PRESETS: { label: string; m: number }[] = [
  { label: "Dash",      m: 500 },
  { label: "Sprint",    m: 1200 },
  { label: "Marathon",  m: 2400 },
  { label: "Grand Prix", m: 3000 },
];

// Special event creators (wallet → display name), from gigaverse.io bundle
const SPECIAL_EVENT_CREATORS: { wallets: string[]; name: string }[] = [
  {
    name: "Giga God Race",
    wallets: [
      "0x852ac0bb405497fbc83e39ddaa623b7a4e091729",
      "0x10a4523b1df2f3a348c83f20ff96862e2ae25c85",
      "0x5a3e961e0f1e33e8f76f1d98d6ac843d6e56cde2",
      "0x9f7a3ef5e55df6e1b6f5eab0bef0c35e2a0f8ef9",
      "0x0b2f186de0b4945aa5fd2089a554d7047a5cbdee",
    ],
  },
];

function deriveRaceName(trackLength: number | null, entryFeeWei: bigint | undefined, creator: string | null): string {
  // Special event check (creator wallet match)
  if (creator) {
    const lc = creator.toLowerCase();
    const evt = SPECIAL_EVENT_CREATORS.find((e) => e.wallets.some((w) => w.toLowerCase() === lc));
    if (evt) return evt.name;
  }

  const fee = entryFeeWei ?? 0n;
  const distPreset = DISTANCE_PRESETS.find((p) => p.m === trackLength) ?? null;
  const feePreset = FEE_PRESETS.find((p) => p.wei === fee) ?? null;

  if (!distPreset || !feePreset) return "Custom Race";
  // Format: "{fee} {distance}" e.g. "Scouting Sprint", "Amateur Marathon"
  return feePreset.label === distPreset.label
    ? feePreset.label
    : `${feePreset.label} ${distPreset.label}`;
}

import type {
  Gigling,
  GiglingRanges,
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


const VALID_RARITIES = new Set<string>(["uncommon", "rare", "epic", "legendary", "relic", "giga"]);

// giglingracing.com returns rarity as a number (0–5); 0 = unhatched/unknown
const RARITY_BY_NUMBER: Record<number, Rarity> = {
  0: "uncommon",
  1: "uncommon",
  2: "rare",
  3: "epic",
  4: "legendary",
  5: "relic",
};

function toRarity(v: unknown): Rarity {
  if (typeof v === "number") return RARITY_BY_NUMBER[v] ?? "uncommon";
  const s = str(v).toLowerCase();
  return VALID_RARITIES.has(s) ? (s as Rarity) : "uncommon";
}

function rangeMax(v: unknown): number {
  if (v && typeof v === "object") return num((v as Record<string, unknown>).max);
  return 0;
}

function toTrait(raw: unknown): Trait | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  // giglingracing.com uses `tier` (1-3 or null); legacy format uses `stars`/`star_count`
  const stars = num(r.stars ?? r.star_count ?? r.tier, 1);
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
    // giglingracing.com: rarityName is a string, rarity is a number — prefer the string name
    rarity: toRarity(r.rarityName ?? r.rarity ?? r.rarityTier),
    // giglingracing.com: factionName is a string, faction is a number
    faction: str(typeof r.faction === "string" ? r.faction : (r.factionName ?? r.faction)),
    ownerAddress: r.ownerAddress != null ? str(r.ownerAddress) : null,
  };
}

export function toGigling(raw: unknown): Gigling {
  if (!raw || typeof raw !== "object") {
    return {
      ...toGiglingSummary(raw),
      stats: { start: 0, speed: 0, stamina: 0, finish: 0 },
      ranges: null,
      hatched: false,
      imgUrl: null,
      gender: "",
      trackPreference: null,
      traits: [],
      elo: null,
      ownerAddress: null,
    };
  }
  const r = raw as Record<string, unknown>;
  // giglingracing.com wraps stats/elo/traits inside racePublic
  const racePublic = r.racePublic && typeof r.racePublic === "object"
    ? (r.racePublic as Record<string, unknown>)
    : null;

  // racePublic.revealsPerStat = the 0-10 "stat reveal" values shown in-game
  // (each race progressively reveals more about the gigling's hidden stats)
  const revealsPerStat = racePublic?.revealsPerStat;
  const stats = revealsPerStat && typeof revealsPerStat === "object"
    ? toStats(revealsPerStat)
    : toStats(r.stats ?? r.baseStats);

  const ranges: GiglingRanges | null = racePublic
    ? {
        start: { min: num((racePublic.startRange as Record<string,unknown>)?.min), max: rangeMax(racePublic.startRange) },
        speed: { min: num((racePublic.speedRange as Record<string,unknown>)?.min), max: rangeMax(racePublic.speedRange) },
        stamina: { min: num((racePublic.staminaRange as Record<string,unknown>)?.min), max: rangeMax(racePublic.staminaRange) },
        finish: { min: num((racePublic.finishRange as Record<string,unknown>)?.min), max: rangeMax(racePublic.finishRange) },
      }
    : null;

  const elo = racePublic && typeof racePublic.elo === "number"
    ? racePublic.elo
    : typeof r.elo === "number" ? r.elo : null;

  const rawTraits = (racePublic?.traits ?? r.traits ?? r.attributes) as unknown[] | undefined;
  const traits = Array.isArray(rawTraits)
    ? rawTraits.map(toTrait).filter((t): t is Trait => t !== null)
    : [];

  return {
    ...toGiglingSummary(raw),
    stats,
    ranges,
    hatched: typeof r.hatched === "boolean" ? r.hatched : true,
    imgUrl: typeof r.imgUrl === "string" ? r.imgUrl : null,
    gender: str(r.gender),
    trackPreference: r.trackPreference != null ? str(r.trackPreference) : null,
    traits,
    elo,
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

function resultFromFinalRanking(r: Record<string, unknown>): RaceResult | null {
  if (!Array.isArray(r.finalRanking) || (r.finalRanking as unknown[]).length === 0) return null;
  const ranking = r.finalRanking as unknown[];
  const entries = Array.isArray(r.entries) ? (r.entries as unknown[]) : [];
  const entryByPetId = new Map<string, Record<string, unknown>>();
  for (const e of entries) {
    const entry = e as Record<string, unknown>;
    const pid = strOrNumId(entry.petId);
    if (pid) entryByPetId.set(pid, entry);
  }
  const standings = ranking.map((petId, idx) => {
    const pid = strOrNumId(petId) ?? String(petId);
    const entry = entryByPetId.get(pid);
    return {
      rank: idx + 1,
      gigling: toGiglingSummary({ id: pid, ownerAddress: entry?.ownerAddress }),
    };
  });
  return { standings };
}

export function toRace(raw: unknown): Race {
  if (!raw || typeof raw !== "object") {
    return { id: "unknown", name: null, status: "idle", participants: [], participantCount: 0, startedAt: null, resolvedAt: null, result: null };
  }
  const r = raw as Record<string, unknown>;
  const id = strOrNumId(r.id) ?? strOrNumId(r.raceId) ?? "unknown";
  const phaseCode = num(r.phase ?? r.status ?? r.racePhase);
  const rawParticipants = (r.participants ?? r.entries ?? r.pets ?? r.racers) as unknown[] | undefined;
  const participants = Array.isArray(rawParticipants) ? rawParticipants.map(toParticipant) : [];
  const raceTemp = typeof r.raceTemp === "string" ? r.raceTemp : null;
  const trackLength = typeof r.trackLength === "number" ? r.trackLength : null;
  const entryFeeWei = r.entryFee != null ? BigInt(String(r.entryFee)) : undefined;
  const creator = typeof r.creator === "string" ? r.creator : null;
  return {
    id,
    name: typeof r.name === "string" && r.name.trim() ? r.name.trim() : deriveRaceName(trackLength, entryFeeWei, creator),
    status: phaseToStatus(phaseCode),
    participants,
    participantCount: participants.length || num(r.participantCount ?? r.playerCount ?? r.petCount),
    startedAt: typeof r.startedAt === "number" ? r.startedAt : null,
    resolvedAt: typeof r.resolvedAt === "number" ? r.resolvedAt : null,
    result: toRaceResult(r.result ?? r.outcome) ?? resultFromFinalRanking(r),
    entryFeeWei,
    poolWei: r.pool != null ? BigInt(String(r.pool)) : undefined,
    fieldSize: typeof r.fieldSize === "number" ? r.fieldSize : undefined,
    trackLength: trackLength ?? undefined,
    raceTemp: raceTemp ?? undefined,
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
