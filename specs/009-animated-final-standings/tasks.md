---
description: "Task list for Animated final standings reveal"
---

# Tasks: Animated final standings reveal

**Input**: Design documents from `/specs/009-animated-final-standings/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/final-standings.md, quickstart.md

**Tests**: Only the timing math/formatting module gets unit tests (constitution requires tests for non-UI race-data logic). UI components are intentionally not unit-tested.

**Organization**: Tasks grouped by user story. All three stories render through the same `FinalStandings` component, so they share that file — they are conceptually independent but, when touching `FinalStandings.tsx`, must be applied sequentially (noted in Dependencies).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3 from spec.md

## Path Conventions

Single Next.js app: source under `src/`, tests under `tests/`, static assets under `public/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm tooling and a clean baseline before changes

- [X] T001 Verify `magick` (ImageMagick) is available (`magick -version`) and capture a clean baseline by running `npm test && npm run lint` on branch `009-animated-final-standings`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Extract the standings rendering into a dedicated component without changing behavior, so every user story builds on it and `main` stays shippable

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 Create `src/components/console/race/FinalStandings.tsx` with props `{ standings: Standing[]; resolvePlayerName: (giglingId: string) => string | null | undefined; cancelled?: boolean }`, porting the current static standings markup from `LiveRaceScreen.tsx` (header "FINAL STANDINGS"/"CANCELLED", per-entry rank + player/gigling name + rarity/faction, "WINNER" tag, and the "Results unavailable" fallback) — pure static list, no new behavior yet
- [X] T003 Wire `src/components/console/screens/LiveRaceScreen.tsx` to render `<FinalStandings standings={race.result?.standings ?? []} resolvePlayerName={playerNameFor} cancelled={status === "cancelled"} />` in place of the inline standings block (~lines 301–336), preserving the phase-gating condition and the footer; confirm the screen looks/behaves identically to before

**Checkpoint**: Standings render via the new component with no visible change — app builds and is deployable

---

## Phase 3: User Story 1 - Suspenseful sequential reveal (Priority: P1) 🎯 MVP

**Goal**: Reveal finishers one at a time, sliding up from the bottom (1st → last), slower for the top 3 and faster from 4th on; respect reduced motion.

**Independent Test**: Finish/replay a race, open FINAL STANDINGS, observe entries appear sequentially with slide-up motion, top 3 noticeably slower; with OS reduce-motion on, the full list appears immediately.

- [X] T004 [P] [US1] Add a one-shot `gp-standing-rise` keyframe (`opacity 0→1`, `translateY(8px)→0`, ~180–260ms, ease-out) in `src/app/globals.css`, plus a `@media (prefers-reduced-motion: reduce)` guard disabling it (mirroring the existing `gp-cursor-bounce` guard)
- [X] T005 [US1] In `src/components/console/race/FinalStandings.tsx`, add a `useReducedMotion()` helper (matchMedia, as in `RaceScene.tsx:55`) and a `revealedCount` state driven by a self-scheduling `setTimeout`: slow delay (~700–900ms) while revealing ranks 1–3, fast delay (~200–300ms) for ranks 4+; when reduced motion is on, initialize `revealedCount` to `standings.length` (no sequencing)
- [X] T006 [US1] In `FinalStandings.tsx`, render only the first `revealedCount` entries, applying the `gp-standing-rise` animation to each entry as it appears; stop scheduling once `revealedCount === standings.length` (static list, FR-015) and clear the pending timer on unmount/early exit (FR-014)

**Checkpoint**: Sequential slide-up reveal works with tiered cadence and reduced-motion fallback

---

## Phase 4: User Story 2 - Podium emphasis for the top three (Priority: P1)

**Goal**: Give ranks 1/2/3 gold/silver/bronze accent borders, stronger typographic emphasis, and a medal image to the left of the position.

**Independent Test**: Open FINAL STANDINGS with ≥3 finishers; the first three rows are visually distinct, carry gold/silver/bronze accents in order, and show a transparent (no magenta) medal image beside positions 1–3.

- [X] T007 [P] [US2] Process the medal images in place (overwrite, don't keep originals): for each of `public/scene/gold.png`, `silver.png`, `bronze.png` run `magick <file> -fuzz 12% -transparent '#FF00FF' -trim +repage -resize 96x96 -strip <file>`; then verify with `identify`/`ls -la` that each has a transparent background (no magenta) and is in the KB range (target < ~30 KB)
- [X] T008 [P] [US2] Register `medal-gold`/`medal-silver`/`medal-bronze` keys mapping to `/scene/{gold,silver,bronze}.png` in `src/lib/racing/scene/assets.ts`
- [X] T009 [US2] In `src/components/console/race/FinalStandings.tsx`, apply gold/silver/bronze accent borders and more prominent typography to ranks 1/2/3 (distinct from rank 4+ rows), using the existing theme tokens/skin system
- [X] T010 [US2] In `FinalStandings.tsx`, render the matching medal image (`resolveSceneAsset("medal-gold"|"medal-silver"|"medal-bronze")`) immediately to the left of the position for ranks 1–3 only, with a graceful fallback (no broken-image placeholder if the asset fails to load)

**Checkpoint**: Podium rows show accents + medals; ranks 4+ unaffected

---

## Phase 5: User Story 3 - Timing details on the result (Priority: P2)

**Goal**: Show the winner's total race time (emphasized), the 2nd/3rd gaps behind the winner, and for ranks 4+ only position + player name + gap.

**Independent Test**: Open FINAL STANDINGS after a race; winner shows a prominent total time, 2nd/3rd show `+Xs` gaps, and 4th+ rows show only position, player name, and `+Xs` (no rarity/faction). Missing timing is omitted cleanly.

- [X] T011 [P] [US3] Extend `Standing` in `src/lib/racing/types.ts` with optional `finishSeconds?: number` and `gapToWinnerSeconds?: number` (both optional for backward compatibility)
- [X] T012 [P] [US3] Create `src/lib/racing/standingsTiming.ts` with pure helpers `finishSecondsFor(finishedAtTick, secondsPerTick)`, `gapToWinnerSeconds(entrySeconds, winnerSeconds)` (clamp ≥ 0), `formatTotalTime(seconds)` (e.g. `12.4s`, `1:03.2` ≥60s), `formatGap(seconds)` (e.g. `+1.23s`) — explicit types, no `any`
- [X] T013 [US3] Add `tests/unit/standingsTiming.test.ts` covering the cases in `contracts/final-standings.md` §1 (finish from tick, null→undefined, gap clamp/undefined, total-time and gap formatting); run `npm test` (depends on T012)
- [X] T014 [US3] In `src/hooks/useLiveRace.ts` standings-build block (~lines 346–377), set `finishSeconds`/`gapToWinnerSeconds` on each `Standing` from `pet.finishedAtTick` and `secondsPerTick` (winner = rank 1's `finishSeconds`), using the helpers from T012; omit fields when `finishedAtTick`/winner time is null (depends on T011, T012)
- [X] T015 [US3] In `src/components/console/race/FinalStandings.tsx`, render tiered timing: rank 1 = emphasized total time (`formatTotalTime`); ranks 2–3 = `formatGap` behind winner; ranks 4+ = position + player name + gap only (omit rarity/faction); omit any field whose value is `undefined` with no placeholder (FR-013)

**Checkpoint**: All three stories functional and independently verifiable

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Quality gates and final validation

- [X] T016 [P] Confirm `FinalStandings.tsx` and `LiveRaceScreen.tsx` stay under ~500 lines with explicit types and no `any`; extract a sub-helper if needed
- [ ] T017 Run the `quickstart.md` manual verification: sequential reveal + tiered cadence, podium accents + transparent medals, winner total time / 2-3 gaps / 4+ position+name+gap, reduced-motion instant list, back (B) mid-reveal exits cleanly, and final-standings music unchanged (FR-011)
- [X] T018 Run `npm test && npm run lint` and resolve any failures

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories (creates the shared `FinalStandings` component)
- **User Stories (Phases 3–5)**: All depend on Foundational completion
- **Polish (Phase 6)**: Depends on the desired user stories being complete

### User Story Dependencies

- **US1 (P1)**: After Foundational. No dependency on US2/US3.
- **US2 (P1)**: After Foundational. No dependency on US1/US3.
- **US3 (P2)**: After Foundational. No dependency on US1/US2.

### Shared-file caveat

T005, T006, T009, T010, T015 all edit `src/components/console/race/FinalStandings.tsx`. They are not parallel with each other even though they belong to different stories — apply them sequentially to avoid conflicts. Tasks marked **[P]** touch distinct files (`globals.css`, `assets.ts`, `types.ts`, `standingsTiming.ts`, the medal PNGs) and can run in parallel.

### Within each user story

- US1: T004 (CSS) ∥ then T005 → T006 (component)
- US2: T007 (assets) ∥ T008 (registry) → T009 → T010 (component)
- US3: T011 (types) ∥ T012 (helpers) → T013 (tests) ; T011+T012 → T014 (hook) → T015 (component)

---

## Parallel Example: kick-off after Foundational

```bash
# Distinct-file tasks that can run in parallel early:
Task: "T004 Add gp-standing-rise keyframe + reduced-motion guard in src/app/globals.css"
Task: "T007 Process medal PNGs in public/scene/ (chroma-key + downscale, overwrite)"
Task: "T008 Register medal keys in src/lib/racing/scene/assets.ts"
Task: "T011 Extend Standing type in src/lib/racing/types.ts"
Task: "T012 Add standingsTiming.ts pure helpers"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1: Setup
2. Phase 2: Foundational (component extraction — app unchanged, still shippable)
3. Phase 3: US1 sequential reveal
4. **STOP and VALIDATE**: the reveal works end-to-end
5. Deploy/demo

### Incremental Delivery

1. Setup + Foundational → standings render via new component (no regression)
2. US1 → sequential slide-up reveal → demo (MVP)
3. US2 → podium accents + medals → demo
4. US3 → timing details → demo
5. Polish → lint/tests/quickstart green

---

## Notes

- [P] = different files, no dependencies. The `FinalStandings.tsx` edits across stories are sequential (same file).
- Only `standingsTiming` has unit tests; UI is verified via `quickstart.md`.
- Medal PNG processing overwrites the originals in place (per builder) — verify transparency + KB size before committing.
- Keep final-standings music untouched (FR-011) — do not edit `musicContext.ts`/`useBackgroundMusic`.
- Commit after each task or logical group; create the PR (`feat(009): …`) as the final step once tests + lint pass.
