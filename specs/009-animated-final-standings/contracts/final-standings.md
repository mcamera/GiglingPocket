# Contracts: Animated final standings reveal

This feature is internal UI plus a pure timing module. The "contracts" are the component prop contract, the pure-helper signatures (unit-tested), and the CSS animation contract.

## 1. Pure timing module — `src/lib/racing/standingsTiming.ts`

```ts
/** seconds = finishedAtTick × secondsPerTick. Returns undefined if finishedAtTick is null. */
export function finishSecondsFor(
  finishedAtTick: number | null,
  secondsPerTick: number,
): number | undefined;

/** gap = entrySeconds − winnerSeconds, clamped to >= 0. undefined if either is undefined. */
export function gapToWinnerSeconds(
  entrySeconds: number | undefined,
  winnerSeconds: number | undefined,
): number | undefined;

/** Winner total time, e.g. "12.4s" or "1:03.2" when >= 60s. */
export function formatTotalTime(seconds: number): string;

/** Gap label, e.g. "+1.23s". For 0 returns "+0.00s". */
export function formatGap(seconds: number): string;
```

**Contract tests** (`tests/unit/standingsTiming.test.ts`):
- `finishSecondsFor(40, 0.1) === 4` ; `finishSecondsFor(null, 0.1) === undefined`.
- `gapToWinnerSeconds(5, 4) === 1` ; `gapToWinnerSeconds(4, 4) === 0` ; `gapToWinnerSeconds(undefined, 4) === undefined` ; negative input clamps to `0`.
- `formatTotalTime(12.37)` → `"12.4s"` ; `formatTotalTime(63.2)` → `"1:03.2"`.
- `formatGap(1.234)` → `"+1.23s"` ; `formatGap(0)` → `"+0.00s"`.

(Exact string formats may be tuned during implementation; tests are the source of truth once written.)

## 2. Component contract — `src/components/console/race/FinalStandings.tsx`

```ts
interface FinalStandingsProps {
  /** Final order with timing already attached; rank 1 first. */
  standings: Standing[];
  /** Resolve a gigling id to the owner's display name (existing playerNameFor). */
  resolvePlayerName: (giglingId: string) => string | null | undefined;
  /** When true, render the cancelled header instead of "FINAL STANDINGS". */
  cancelled?: boolean;
}
```

**Behavioral contract**:
- Reveals entries sequentially in `rank` order (1 → N); each entry slides up on entry.
- Ranks 1–3 revealed on the slow cadence; ranks 4+ on the fast cadence.
- Podium accents: rank 1 gold border, rank 2 silver, rank 3 bronze; podium rows more emphasized than field rows.
- Medal image to the left of the position for ranks 1/2/3 (`medal-gold`/`medal-silver`/`medal-bronze` via `resolveSceneAsset`); none for rank 4+ (FR-006, see research R2).
- Rank 1 shows total time (emphasized); ranks 2–3 show `+gap`; ranks 4+ show position + name + `+gap` only.
- `undefined` timing fields are omitted (no placeholder).
- Reduced-motion: all rows shown immediately, no slide animation.
- When `standings` is empty / unavailable, shows the existing "Results unavailable" message.
- Cleans up its reveal timer on unmount (no state update after teardown).

## 3. CSS animation contract — `src/app/globals.css`

- A one-shot slide-up keyframe (e.g. `gp-standing-rise`): `from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; }`, short duration (~180–260 ms), `ease-out`, no infinite loop.
- Under `@media (prefers-reduced-motion: reduce)`, the animation is disabled (`animation: none`), matching the existing `gp-cursor-bounce` guard.

## 4. Asset-processing contract — medal images (build-time, one-off)

- Inputs: `public/scene/gold.png`, `silver.png`, `bronze.png` — magenta `#FF00FF` background, ~1 MB, 1254×1254.
- Operation (overwrite in place; do not keep originals): chroma-key `#FF00FF` → transparent (with fuzz for anti-aliased edges), trim transparent border, downscale to a small square (~96×96), strip metadata.
- Outputs (acceptance): each PNG has a transparent background (no magenta remains) and a file size in the **KB** range (target < ~30 KB each), still visually a clean medal.
- Registry: `resolveSceneAsset` resolves `medal-gold`/`medal-silver`/`medal-bronze` → `/scene/{gold,silver,bronze}.png`.
- Tooling: ImageMagick `magick` (already installed), a one-off command — not added as a runtime/`package.json` dependency.

## 5. Unchanged contracts (regression guards)

- Final-standings **music** behavior (`musicContext.ts` / `useBackgroundMusic`) is NOT modified (FR-011).
- The race-phase / `isStandingsVisible` orchestration in `LiveRaceScreen.tsx` is preserved; only the rendered standings block is swapped for `<FinalStandings/>`.
- Existing standings data shape stays backward-compatible (new fields optional).
