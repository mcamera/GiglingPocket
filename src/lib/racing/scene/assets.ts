const BASE = "/skins/scene/";

const KNOWN: Record<string, string> = {
  "gigling-run": `${BASE}gigling-run.png`,
  "gigling-boost": `${BASE}gigling-boost.png`,
  "track-ground": `${BASE}track-ground.png`,
  "fx-flame": `${BASE}fx-flame.png`,
  "fx-snowflake": `${BASE}fx-snowflake.png`,
};

for (let i = 0; i <= 8; i++) {
  for (const layer of ["far", "mid", "near"] as const) {
    KNOWN[`bg-${i}-${layer}`] = `${BASE}bg-${i}-${layer}.png`;
  }
}

/** Resolve a scene asset key to a URL. Returns null if the key is unknown. */
export function resolveSceneAsset(key: string): string | null {
  return KNOWN[key] ?? null;
}
