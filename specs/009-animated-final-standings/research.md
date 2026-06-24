# Phase 0 Research: Animated final standings reveal

## R1 — Source of total race time and gaps

**Decision**: Derive finish time per finisher as `finishedAtTick × secondsPerTick`; gap = `finishSeconds − winnerFinishSeconds`. Attach `finishSeconds` and `gapToWinnerSeconds` to each `Standing` at the point standings are built in `useLiveRace.ts`.

**Rationale**: Both inputs already exist exactly where standings are constructed (the `isFinished` block, ~`useLiveRace.ts:346–377`): `RawPet.finishedAtTick` (already used at line 257 for the `finished` flag) and `config.secondsPerTick` (line 317). No new fetch, no scanning of position frames, no new data source — satisfies Principle IV (real data) and keeps the change additive.

**Alternatives considered**:
- *Scan tick `positions[]` for the first frame crossing `trackLengthM`*: redundant — `finishedAtTick` already encodes this and is authoritative.
- *Compute timing in the UI component from `animState`*: rejected — `animState` only holds the current frame, not per-pet finish ticks; the build site already has the right data.
- *Fetch a separate results/timing endpoint*: rejected — unnecessary network work and risks non-real/derived data drift.

**Edge handling**: If `finishedAtTick` is null (DNF / never crossed), omit `finishSeconds` and `gapToWinnerSeconds` for that entry (FR-013). If the winner has no `finishSeconds`, omit the emphasized total time and all gaps (they are undefined without a baseline).

## R2 — Medal symbol via dedicated image assets (FR-006)

**Decision**: The builder supplied dedicated medal **image** assets — `public/scene/gold.png`, `silver.png`, `bronze.png` — so the "medal symbol" requirement (FR-006) is satisfied with these images rather than a font glyph. Render the matching medal image immediately to the left of the position indicator for ranks 1/2/3 respectively. The Press Start 2P font's lack of a medal glyph is now moot — the asset, not the font, is the symbol source. (This supersedes the earlier "omit the medal" decision.)

The supplied PNGs have a **magenta `#FF00FF` background** and are large (~1 MB, 1254×1254). Two things are required before they can be used (handled by the asset-processing step, R7):
1. **Chroma-key** the magenta to transparent — the scene pipeline expects pre-keyed transparent PNGs (`assets.ts:35` "no runtime chroma-key needed"); we must not chroma-key at runtime.
2. **Downscale** to the KB range — medals render tiny (next to a position number on a small console screen); ~1 MB source images are wasteful for a PWA.

Reference the assets through `resolveSceneAsset` for consistency with other scene art: add keys `medal-gold` / `medal-silver` / `medal-bronze` → `/scene/{gold,silver,bronze}.png`.

**Rationale**: The user explicitly created and placed these assets to act as the medals; using them honors the request and reads better than a colored border alone. Keying + resizing follows the existing scene-asset convention (pre-keyed transparent PNGs) and Principle VI (lean, deployable PWA).

**Alternatives considered**:
- *Unicode medal emoji 🥇🥈🥉*: rejected — not "our" asset, clashes with pixel aesthetic, cross-platform inconsistency.
- *Runtime chroma-key of magenta*: rejected — the pipeline expects pre-keyed PNGs; runtime keying adds per-frame cost and complexity.
- *Ship the 1 MB originals as-is*: rejected — needless payload for a thumbnail-sized medal.

## R7 — Medal asset processing (build-time, one-off)

**Decision**: As part of implementation, process the three medals **in place** (overwrite; do not keep originals — per the builder) with ImageMagick 7 (`magick`, already installed), turning each into a small, transparent PNG. Representative command per file:

```sh
magick public/scene/gold.png -fuzz 12% -transparent '#FF00FF' \
  -trim +repage -resize 96x96 -strip public/scene/gold.png
```

(repeat for `silver.png`, `bronze.png`). `-fuzz` absorbs anti-aliased magenta edges; `-trim +repage` removes the now-transparent border; `-resize 96x96` (final on-screen size is smaller, this leaves headroom for HiDPI) brings each file into the low-KB range; `-strip` drops metadata. Exact fuzz/size are tuning details for the task.

**Rationale**: Consistent with feature 008's pattern of using a one-off CLI tool for asset prep (not a runtime dependency). ImageMagick is present; one command per file is simplest. Overwriting matches the builder's instruction.

**Alternatives considered**:
- *`sharp` in a Node script*: rejected — adds a build dep for a 3-file one-off; `magick` is already available.
- *Keep originals + emit resized copies under a new name*: rejected — builder said overwrite, don't keep old images.

## R3 — Reveal sequencing & cadence

**Decision**: Drive the reveal with a `revealedCount` state incremented by a self-scheduling `setTimeout`. Use a slower delay for ranks 1–3 (~700–900 ms each) and a faster delay for ranks 4+ (~200–300 ms each). Each row, when it enters, plays a one-shot CSS slide-up (`translateY(+8px)→0`, `opacity 0→1`). Exact ms values are tuning details finalized during implementation.

**Rationale**: A timer-driven count is the simplest React-idiomatic approach (no animation library; matches existing hand-rolled timers in `useLiveRace`/`RaceScene`). CSS keyframes keep motion off the main thread and are trivially gated by `prefers-reduced-motion`.

**Alternatives considered**:
- *CSS `animation-delay` staggering only (no JS counter)*: rejected — harder to gate per-tier cadence and to settle/teardown cleanly on early exit.
- *Animation library (Framer Motion)*: rejected — new dependency for a single screen; against minimal-footprint posture for a 10-day sprint.

## R4 — Reduced-motion behavior (FR-012)

**Decision**: Reuse the existing `useReducedMotion()` pattern (`window.matchMedia("(prefers-reduced-motion: reduce)")`, as in `RaceScene.tsx:55`). When reduced motion is on, set all rows revealed immediately and render without the slide-up keyframe. Also guard the keyframe in `globals.css` under `@media (prefers-reduced-motion: reduce)` (consistent with existing `gp-cursor-bounce` handling at `globals.css:82`).

**Rationale**: Matches an established project convention; double-guarding (JS + CSS) is the pattern already used elsewhere.

**Alternatives considered**: New preference flag in `LocalPreferenceStore` — rejected; OS-level `prefers-reduced-motion` is the existing source of truth across the app.

## R5 — Component extraction & file size

**Decision**: Extract the standings rendering out of `LiveRaceScreen.tsx` into a new `FinalStandings.tsx` component that receives the standings (with timing), the player-name resolver, and the cancelled/results-unavailable state.

**Rationale**: `LiveRaceScreen.tsx` already carries substantial logic; the reveal adds state + timers + tiered rendering. Extraction keeps both files within the ~500-line target and gives the reveal a single responsibility (Principle: SRP / file size).

**Alternatives considered**: Keep inline — rejected; would bloat `LiveRaceScreen` and mix race-phase orchestration with standings presentation.

## R6 — Time formatting

**Decision**: Format the winner total time and gaps with a small pure helper. Total time as seconds with one or two decimals (e.g., `12.4s`) and, if it exceeds 60 s, `M:SS.s`. Gaps as `+S.SSs` (e.g., `+1.23s`). Helper lives in `standingsTiming.ts` and is unit-tested.

**Rationale**: Race durations (secondsPerTick ≈ 0.1 × tens–hundreds of ticks) are typically tens of seconds; a compact seconds format reads cleanly on a small console screen. Centralizing + testing formatting satisfies the non-UI-logic test rule and avoids `toFixed` drift.

**Alternatives considered**: Always `MM:SS.mmm` — rejected as visually heavy for sub-minute races on a tiny screen.
