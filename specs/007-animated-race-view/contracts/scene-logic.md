# Contract: Pure Scene Logic (unit-tested)

Pure, DOM-free functions under `src/lib/racing/scene/`. These are the **critical non-UI logic**
that gets unit tests (`npm test`). No `any`; explicit types; small functions.

## `weather.ts`
```ts
export type Weather = "snow" | "heat" | "clear"; // snow = grey overcast + cold wind + snowflakes
export function weatherForTemp(raceTemp: string | null | undefined): Weather;
```
**Rules**
- `"cold"` → `"snow"`; `"hot"` → `"heat"`; everything else (`"average"`, `null`, `undefined`,
  unknown) → `"clear"`. Case-insensitive on the input.

**Tests**
- cold→snow, hot→heat, average→clear, null→clear, undefined→clear, "COLD"→snow, "weird"→clear.

## `factionZone.ts`
```ts
export function factionAtPositionM(segments: TrackSegment[], m: number): number; // 0..8
```
**Rules**
- Returns `factionId` of the segment where `startM <= m < endM`.
- `m` before first segment → first segment's faction; at/after last → last segment's faction.
- Empty segments → `0` (neutral).

**Tests**
- mid-segment hit; exact boundary picks the next segment; below-range clamps to first;
  above-range clamps to last; empty → 0.

## `camera.ts`
```ts
export interface RunnerPos { id: string; positionM: number; rank: number; slot: number; }

// next runner AHEAD (greater positionM) or BEHIND (lesser); clamp at boundary (return current id)
export function selectAdjacentRunner(
  runners: RunnerPos[], currentId: string | null, dir: "up" | "down"
): string;

// world position the camera centers on for a given selection (or leader if none)
export function cameraFocusPositionM(
  runners: RunnerPos[], selectedId: string | null
): number;
```
**Rules**
- Ordering by `positionM` ascending; ties broken by `rank` (lower first) then `slot`.
- `dir="up"` → first runner with `positionM` strictly greater than current (the one ahead);
  `dir="down"` → first strictly lesser (the one behind). No wrap: at the front/back, return the
  current id unchanged.
- `currentId=null` (auto/leader): `up` selects the leader's neighbor ahead is undefined → stays
  on leader; treat null as "leader" for neighbor math. `cameraFocusPositionM(null)` =
  leader's `positionM` (max positionM; ties by rank).
- All functions are total (never throw) for 2–8 runners; empty list → focus 0 / id "".

**Tests**
- up/down move to correct neighbor by positionM; tie-break order; clamp at both boundaries;
  null selection → leader focus; 2-runner and 8-runner fields; selected runner finished (still
  resolvable).

## `layout.ts` (optional helper)
```ts
export function laneLayout(fieldSize: number, bandHeightPx: number):
  { spacingPx: number; spriteScale: number };
```
**Rules**
- Interpolate spacing and sprite scale between the 2-runner (roomy/large) and 8-runner
  (tight/smaller) extremes so the band is neither sparse nor cramped (FR-011).
**Tests**: fieldSize=2 and 8 produce expected monotonic spacing/scale; clamps outside 2–8.
