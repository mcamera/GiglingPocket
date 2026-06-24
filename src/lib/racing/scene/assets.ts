const BASE = "/scene/";

/** Faction id → lowercase slug used in crowd / gigling asset filenames. */
const FACTION_SLUG: Record<number, string> = {
  0: "neutral", 1: "crusader", 2: "overseer", 3: "athena",
  4: "archon",  5: "foxglove", 6: "summoner", 7: "chobo",  8: "gigus",
};

// Keys use the Weather type values ("clear" | "snow" | "heat") so call-sites can use
// the Weather value directly.  File names on disk use the human-readable synonyms.
const KNOWN: Record<string, string> = {
  "gigling-sheet":  `${BASE}gigling-sheet.png`,
  "sky-clear":      `${BASE}sky-average.png`,
  "sky-snow":       `${BASE}sky-cold.png`,
  "sky-heat":       `${BASE}sky-hot.png`,
  "track-clear":    `${BASE}track-average.png`,
  "track-snow":     `${BASE}track-cold.png`,
  "track-heat":     `${BASE}track-hot.png`,
  "finish-line":    `${BASE}finish-line.png`,
};
// NOTE: snow/heat weather effects are drawn in code (WeatherOverlay canvas);
// there are intentionally no fx-* image assets.

for (const [id, slug] of Object.entries(FACTION_SLUG)) {
  KNOWN[`crowd-${id}`] = `${BASE}crowd-${slug}.png`;
  // Per-faction gigling run/boost sprite sheet (2 rows × 6 cols, recolored offline).
  KNOWN[`gigling-${id}`] = `${BASE}gigling-${slug}.png`;
}

// Podium medal images (pre-keyed transparent PNGs, 009-animated-final-standings).
KNOWN["medal-gold"]   = `${BASE}gold.png`;
KNOWN["medal-silver"] = `${BASE}silver.png`;
KNOWN["medal-bronze"] = `${BASE}bronze.png`;

/**
 * Resolve a scene asset key to a URL. Returns null if the key is unknown.
 * Keys: sky-{clear|snow|heat}, crowd-{0-8}, track-{clear|snow|heat},
 *       gigling-{0-8}, gigling-sheet, finish-line,
 *       medal-gold, medal-silver, medal-bronze.
 *
 * Gigling sheets are pre-keyed transparent PNGs (no runtime chroma-key needed).
 */
export function resolveSceneAsset(key: string): string | null {
  return KNOWN[key] ?? null;
}
