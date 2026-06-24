# Phase 1 Data Model: Animated final standings reveal

No persistent storage. This feature extends an existing in-memory type and adds derived, transient view state.

## Extended entity: `Standing` (`src/lib/racing/types.ts`)

Existing:

```ts
export interface Standing {
  rank: number;
  gigling: GiglingSummary;
}
```

Extended (additive, both optional for backward compatibility and FR-013):

```ts
export interface Standing {
  rank: number;
  gigling: GiglingSummary;
  /** Total race time in seconds (finishedAtTick × secondsPerTick). Omitted if DNF/unknown. */
  finishSeconds?: number;
  /** Gap behind the 1st-placed finisher in seconds (>= 0). Omitted if own or winner time unknown. */
  gapToWinnerSeconds?: number;
}
```

**Population site**: `useLiveRace.ts`, in the `isFinished` standings-build block. For each `petId` in `finalRanking`:
- `finishSeconds = pet.finishedAtTick != null ? pet.finishedAtTick * (msPerTick / 1000) : undefined`
- winner = rank 1 entry's `finishSeconds`
- `gapToWinnerSeconds = (finishSeconds != null && winnerSeconds != null) ? finishSeconds - winnerSeconds : undefined`

**Validation / rules**:
- `finishSeconds >= 0`; rank 1's gap is `0` (or omitted from display — see view rules).
- `gapToWinnerSeconds >= 0` (ranks are sorted by finish, so later ranks finish no earlier).
- Ties: equal `finishSeconds` → equal `gapToWinnerSeconds`; ordering follows provided `rank`.

## Derived classification (view-only, not stored)

- **Tier**: `podium` when `rank <= 3`, else `field`.
- **Accent**: `rank === 1 → gold`, `rank === 2 → silver`, `rank === 3 → bronze`, else none.
- **Medal image**: `rank === 1 → resolveSceneAsset("medal-gold")`, `2 → "medal-silver"`, `3 → "medal-bronze"`, else none — rendered to the left of the position. Assets are the pre-processed (chroma-keyed, downscaled) PNGs under `public/scene/`.

## Transient view state (`FinalStandings` component)

| State | Type | Purpose |
|-------|------|---------|
| `revealedCount` | `number` | How many top rows are currently shown; incremented by timer until it reaches `standings.length`. Starts at `standings.length` when reduced-motion is on. |

**Per-entry display rules** (FR-006/007/008/009/010):
- **Rank 1 (gold)**: gold medal image + existing info (name + rarity/faction) **+** total race time (`finishSeconds`), most-emphasized.
- **Rank 2 (silver) / Rank 3 (bronze)**: silver/bronze medal image + existing info **+** gap behind winner (`+gapToWinnerSeconds`).
- **Rank 4+**: position + player name + gap behind winner only (no medal, no rarity/faction).
- Any timing field whose value is `undefined` is omitted with no placeholder (FR-013).

## Reveal sequence (transient)

- Order: by `rank` ascending (1 → N).
- Cadence: ranks 1–3 use the slow delay; ranks 4+ use the fast delay (R3).
- Completion: when `revealedCount === standings.length`, no further timers; list is static (FR-015).
- Teardown: pending timer cleared on unmount / back navigation (FR-014).
