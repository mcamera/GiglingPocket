const BASE = "/scene/";

/** Faction id → lowercase slug used in crowd asset filenames. */
const CROWD_SLUG: Record<number, string> = {
  0: "neutral", 1: "crusader", 2: "overseer", 3: "athena",
  4: "archon",  5: "foxglove", 6: "summoner", 7: "chobo",  8: "gigus",
};

// Keys use the Weather type values ("clear" | "snow" | "heat") so call-sites can use
// the Weather value directly.  File names on disk use the human-readable synonyms.
const KNOWN: Record<string, string> = {
  "gigling-run":    `${BASE}gigling-run.png`,
  "gigling-boost":  `${BASE}gigling-boost.png`,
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

for (const [id, slug] of Object.entries(CROWD_SLUG)) {
  KNOWN[`crowd-${id}`] = `${BASE}crowd-${slug}.png`;
}

/**
 * Resolve a scene asset key to a URL. Returns null if the key is unknown.
 * Keys: sky-{average|cold|hot}, crowd-{0-8}, track-{average|cold|hot},
 *       gigling-run, gigling-boost, fx-flame, fx-snowflake.
 *
 * Sprite assets with a magenta (#FF00FF) background require CSS mix-blend-mode
 * or canvas chroma-key before compositing over other layers.
 */
export function resolveSceneAsset(key: string): string | null {
  return KNOWN[key] ?? null;
}
