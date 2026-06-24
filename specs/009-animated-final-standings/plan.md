# Implementation Plan: Animated final standings reveal

**Branch**: `009-animated-final-standings` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/009-animated-final-standings/spec.md`

## Summary

Refactor the FINAL STANDINGS view so finishers are revealed sequentially (slide-up from the bottom, 1st → last), with a slower cadence for the podium (ranks 1–3) and a faster cadence from rank 4 onward. The podium gains gold/silver/bronze accent borders, stronger typographic emphasis, and a **medal image** (`public/scene/{gold,silver,bronze}.png`) to the left of the position; the winner shows the total race time (emphasized) and ranks 2/3 show their gap (in seconds) behind the winner; ranks 4+ show only position, player name, and gap behind the winner. Reduced-motion users get the full list immediately. Final-standings music is untouched.

The builder supplied the three medal PNGs with a magenta `#FF00FF` background at ~1 MB each; the implementation must chroma-key the magenta to transparent and downscale them into the KB range, overwriting the originals (see research R2/R7).

Timing data is already available at the point standings are built: each pet carries `finishedAtTick` and the race config carries `secondsPerTick`, so `finishSeconds = finishedAtTick × secondsPerTick` and `gapToWinner = finishSeconds − winnerFinishSeconds`. No new data source, no network changes.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Tailwind CSS 3.4; `Press Start 2P` local pixel font (`next/font/local`); existing `LocalPreferenceStore` (`gp.prefs`); existing `useLiveRace` hook + `Race`/`Standing` types
**Storage**: None new. Reduced-motion read via `window.matchMedia("(prefers-reduced-motion: reduce)")` (existing `useReducedMotion` pattern in `RaceScene.tsx`)
**Testing**: Vitest (`npm test` → `vitest run`); unit tests under `tests/unit/*.test.ts`
**Target Platform**: Installable PWA in modern browsers (mobile + desktop)
**Project Type**: Web application — single Next.js app under `src/`
**Performance Goals**: Smooth 60 fps slide-in per row; full reveal of a typical field completes within a few seconds; podium cadence perceptibly slower than the field
**Constraints**: Files < 500 lines, functions ~4–20 lines, no `any`, explicit types; real Gigaverse data only; `main` stays deployable
**Scale/Scope**: One screen (FINAL STANDINGS) inside the console shell; typical field 2–8 finishers, must tolerate larger fields with scrolling

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Spec-Driven Development First** — PASS. Spec written and validated before this plan; scope is a presentation refactor of an existing P2/P3 screen, no roadmap reordering.
- **II. Read/Write Separation** — PASS (hard gate). Purely read-only presentation; no wallet, no JWT, no contract or REST write touched. Timing derived from already-fetched read data.
- **III. Experience-First, Minimally Functional** — PASS. Improves polish of a real, functional screen using real finish data; no mockups.
- **IV. Real Gigaverse Data Only** — PASS (hard gate). Finish times/gaps derive from real `/tick` replay data (`finishedAtTick`, `secondsPerTick`). Mocks only in unit tests via named fakes.
- **V. Faithful Colorful Retro Art Direction** — PASS. Gold/silver/bronze accents + Press Start 2P emphasis + builder-supplied medal images stay colorful and on-theme; nothing defaults to monochrome. FR-006 is satisfied with dedicated medal PNGs (chroma-keyed + downscaled to match the pre-keyed scene-asset convention) rather than a font glyph (see research R2/R7).
- **VI. Always Ship-Ready** — PASS (hard gate). Incremental, additive change to one component; `main` stays buildable/deployable. Reveal is a single-play, self-settling animation with clean teardown on back/unmount.

**Development Standards** — Timing computation and time formatting are non-UI logic → unit tests required (constitution: race-state parsing covered by tests). The new standings UI component is not required to have tests. Extract a focused `FinalStandings` component to keep `LiveRaceScreen.tsx` within size limits (SRP). Medal images are processed offline with a one-off CLI tool (ImageMagick), not a runtime dependency — consistent with feature 008's asset-build approach.

No violations. Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/009-animated-final-standings/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (UI/component + helper contracts)
│   └── final-standings.md
├── checklists/
│   └── requirements.md  # From /speckit.specify
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
public/scene/
├── gold.png                             # PROCESS in place — chroma-key #FF00FF + downscale to KB
├── silver.png                           # PROCESS in place (overwrite, don't keep original)
└── bronze.png                           # PROCESS in place

src/
├── app/
│   └── globals.css                      # add slide-up keyframe + reduced-motion guard
├── components/console/
│   ├── screens/
│   │   └── LiveRaceScreen.tsx           # replace inline standings block with <FinalStandings/>
│   └── race/
│       └── FinalStandings.tsx           # NEW — sequenced reveal + podium styling + medal + timing
├── lib/racing/
│   ├── types.ts                         # extend Standing with finishSeconds?/gapToWinnerSeconds?
│   ├── standingsTiming.ts               # NEW — pure helpers: compute finish/gaps, format time
│   └── scene/assets.ts                  # add medal-gold/medal-silver/medal-bronze keys
└── hooks/
    └── useLiveRace.ts                   # attach finishSeconds/gap when building result.standings

tests/
└── unit/
    └── standingsTiming.test.ts          # NEW — finish/gap computation + time formatting
```

**Structure Decision**: Single Next.js app (existing layout). The reveal sequencing and podium styling live in a new focused `FinalStandings` component; timing math/formatting live in a pure, unit-tested module (`standingsTiming.ts`) so the constitution's "non-UI logic is tested" rule is satisfied without testing the UI itself. `useLiveRace` is the single place standings are constructed, so timing is attached there. Medal images are resolved through the existing `resolveSceneAsset` registry and processed offline (chroma-key + downscale, overwriting the originals) as a one-off task step.

## Complexity Tracking

No constitution violations — section intentionally empty.
