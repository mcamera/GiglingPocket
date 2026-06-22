const MIN_FIELD = 2;
const MAX_FIELD = 8;

// At 2 runners: spacious. At 8 runners: tight.
const SPACING_AT_2 = 0.42; // fraction of bandHeightPx per lane gap
const SPACING_AT_8 = 0.11;
const SCALE_AT_2 = 1.6;
const SCALE_AT_8 = 0.85;

export function laneLayout(
  fieldSize: number,
  bandHeightPx: number,
): { spacingPx: number; spriteScale: number } {
  const n = Math.min(MAX_FIELD, Math.max(MIN_FIELD, fieldSize));
  const t = (n - MIN_FIELD) / (MAX_FIELD - MIN_FIELD); // 0 at 2 runners, 1 at 8
  const spacingPx = (SPACING_AT_2 + t * (SPACING_AT_8 - SPACING_AT_2)) * bandHeightPx;
  const spriteScale = SCALE_AT_2 + t * (SCALE_AT_8 - SCALE_AT_2);
  return { spacingPx, spriteScale };
}
