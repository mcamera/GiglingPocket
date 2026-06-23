---
description: "Task list for Animated Race View"
---

# Tasks: Animated Race View

**Input**: Design documents from `/specs/007-animated-race-view/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included for the pure scene logic only (`weather`, `factionZone`, `camera`, `layout`)
— this is the project's "critical non-UI logic" per the constitution and is mandated by the
plan. UI components are intentionally not unit-tested (verified via `/dev/replay`).

**Organization**: Tasks are grouped by user story. Priority order: US1 (P1) → US2 (P2) →
US4 (P2) → US3 (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3 / US4 (maps to spec.md user stories)

## Path Conventions

Single Next.js project. Presentation: `src/components/console/race/scene/`; pure logic:
`src/lib/racing/scene/`; hook: `src/hooks/`; unit tests: `tests/unit/*.test.ts` (vitest);
assets: `public/skins/scene/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffolding for the new scene subtree. No new runtime dependencies.

- [X] T001 Create directory scaffolding with `.gitkeep`: `src/components/console/race/scene/`, `src/lib/racing/scene/`, and `public/skins/scene/`
- [X] T002 [P] Add scene view-model types (`Weather`, `SceneRunner`, `CameraState`, `SegmentTheme`, `SceneViewModel`) in `src/lib/racing/scene/types.ts` per data-model.md

**Checkpoint**: Folders and shared types exist; build still green.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Pure, unit-tested scene logic + the camera hook that every story builds on.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [X] T003 [P] Unit test `weatherForTemp` in `tests/unit/sceneWeather.test.ts` (cold→snow, hot→heat, average/null/undefined/unknown→clear, case-insensitive)
- [X] T004 [P] Unit test `factionAtPositionM` in `tests/unit/sceneFactionZone.test.ts` (mid-segment, boundary picks next, below→first, above→last, empty→0)
- [X] T005 [P] Unit test camera helpers in `tests/unit/sceneCamera.test.ts` (`selectAdjacentRunner` up/down by positionM, tie-break rank→slot, clamp at both ends, null=leader; `cameraFocusPositionM` leader/selected; 2- and 8-runner fields)
- [X] T006 [P] Unit test `laneLayout` in `tests/unit/sceneLayout.test.ts` (monotonic spacing/scale between fieldSize 2 and 8, clamps outside 2–8)
- [X] T007 [P] Implement `weatherForTemp(raceTemp): Weather` in `src/lib/racing/scene/weather.ts` (snow = grey overcast + cold wind + snowflakes)
- [X] T008 [P] Implement `factionAtPositionM(segments, m): number` in `src/lib/racing/scene/factionZone.ts`
- [X] T009 [P] Implement `selectAdjacentRunner` + `cameraFocusPositionM` in `src/lib/racing/scene/camera.ts` per contracts/scene-logic.md
- [X] T010 [P] Implement `laneLayout(fieldSize, bandHeightPx)` in `src/lib/racing/scene/layout.ts`
- [X] T011 Implement `useRaceCamera(runners)` hook in `src/hooks/useRaceCamera.ts`: holds `CameraState`, default `follow-leader`, exposes `nav("up"|"down")` (uses `camera.ts`), resets on race change (depends on T009)
- [X] T012 [P] Implement scene asset resolver with graceful fallback in `src/lib/racing/scene/assets.ts` (resolve `scene/*` keys; missing → signal placeholder, never throw) per contracts/assets-manifest.md

**Checkpoint**: `npm test` green for scene logic; hook + helpers ready. User stories can begin.

---

## Phase 3: User Story 1 - Watch Giglings race as animated runners (Priority: P1) 🎯 MVP

**Goal**: Replace the line-and-dot animated view with running Gigling sprites over a parallax
track, camera auto-following the leader, positions tracking real race progress.

**Independent Test**: In `/dev/replay`, pick any recorded race → competitors appear as animated
running sprites whose positions match real progress; the viewport follows the action; replays
are labeled.

- [X] T013 [US1] Build `SceneViewModel` assembly (runners from `animState.participants`, `fieldSize`, `phase` waiting/running/finished, `isReplay`, weather via `weatherForTemp`) inside `src/components/console/race/scene/RaceScene.tsx`
- [X] T014 [P] [US1] Implement `RunnerSprite` (sprite-sheet gallop via CSS `steps()`, placeholder sprite fallback, faction-color tint, screen position from props) in `src/components/console/race/scene/RunnerSprite.tsx`
- [X] T015 [P] [US1] Implement `ParallaxBackground` MVP (neutral/single faction layers + track-ground, `cameraOffsetPx`-driven translate, placeholder art) in `src/components/console/race/scene/ParallaxBackground.tsx`
- [X] T016 [US1] Compose `RaceScene` layers back-to-front (ParallaxBackground → ground → RunnerSprite[] → HUD slot), wire `useRaceCamera` follow-leader, meters→px world mapping, and 2–8 lane layout via `laneLayout` (depends on T011, T013, T014, T015)
- [X] T017 [US1] Add pre-race ("waiting"/starting-grid) and finished-frame states in `RaceScene` mirroring current `RaceTrack` phase logic
- [X] T018 [US1] Delegate `RaceTrack`'s animated branch to `<RaceScene .../>` in `src/components/console/race/RaceTrack.tsx`, keeping the static/open fallback branch intact
- [X] T019 [US1] Thread `raceTemp={race?.raceTemp}` and `playerPetId` from `src/components/console/screens/LiveRaceScreen.tsx` into `RaceTrack`/`RaceScene`
- [X] T020 [US1] Baseline `prefers-reduced-motion` handling for runners/parallax in `RaceScene` (snap positions, no gallop) per research R8

**Checkpoint**: Animated race plays end-to-end from recordings; MVP demoable.

---

## Phase 4: User Story 2 - Follow standings and find my own Gigling (Priority: P2)

**Goal**: Make the spectacle legible — leader distinguished, ranks discoverable, the player's
own Gigling marked even when off-camera.

**Independent Test**: During replay, the leader is visually distinct, each runner's rank is
readable, and the player's Gigling is marked + has an off-screen pointer when out of view.

- [X] T021 [P] [US2] Implement `RaceHud` (compact leader + standings readout, replay label) in `src/components/console/race/scene/RaceHud.tsx`
- [X] T022 [US2] Add leader highlight, rank label (hidden pre-race), and `isYou` marker styling in `src/components/console/race/scene/RunnerSprite.tsx`
- [X] T023 [US2] Add off-screen edge marker for the player's Gigling (direction toward it when not in view) in `RaceHud`/`RaceScene` (FR-005)
- [X] T024 [US2] Mount `RaceHud` in `RaceScene` HUD slot and pass `you`/`showYouOffscreenMarker` derived from camera viewport (depends on T016, T021)

**Checkpoint**: Leader and own-Gigling readable at a glance over the animated scene.

---

## Phase 5: User Story 4 - Steer the camera with the D-pad (Priority: P2)

**Goal**: D-pad Up/Down selects the runner ahead/behind and recenters the camera.

**Independent Test**: During replay, ↑/↓ moves selection to the adjacent runner by track
position and re-centers the camera < 1s; clamps at field boundaries.

- [X] T025 [US4] Expose `navRef` from `RaceScene` (set `navRef.current = camera.nav`) and accept a `navRef` prop in `src/components/console/race/scene/RaceScene.tsx` and `src/components/console/race/RaceTrack.tsx`
- [X] T026 [US4] Accept `liveRaceNavRef` in `src/components/console/screens/LiveRaceScreen.tsx` and pass it down to `RaceTrack`/`RaceScene`
- [X] T027 [US4] Add `liveRaceNavRef` and route `Up`/`Down` on `screen === "live-race"` to it (consume; no fall-through) in `src/components/console/ConsoleShell.tsx`, passing the ref into both live and replay `LiveRaceScreen` render paths (depends on T025, T026)
- [X] T028 [US4] Implement camera recenter animation on selection change + boundary clamp + selected-runner-finished handling in `useRaceCamera`/`RaceScene` (snap when reduced-motion) per research R3 (depends on T011, T016)

**Checkpoint**: Viewer can pan between runners; selection persists in manual mode.

---

## Phase 6: User Story 3 - Themed track, climate, and faction boosts (Priority: P3)

**Goal**: Per-race weather overlay (snow+cold-wind / heat+flames / clear), per-segment faction
landscapes, and visible faction/item boosts.

**Independent Test**: Replay cold/hot/average recordings → weather matches `raceTemp`; landscape
re-themes per faction segment; runners show a boost while crossing faction segments.

- [X] T029 [P] [US3] Implement `WeatherOverlay` canvas (snow + grey overcast tint + cold-wind gusts; heat-haze + flame flecks; clear=none) in `src/components/console/race/scene/WeatherOverlay.tsx`, porting `prototypes/effects-demo.html`
- [X] T030 [US3] Mount `WeatherOverlay` in `RaceScene` driven by `weatherForTemp(raceTemp)` (depends on T016, T029)
- [X] T031 [US3] Extend `ParallaxBackground` to re-theme far/mid/near layers to the focused segment's faction via `factionAtPositionM`, with cross-fade on change and neutral (id 0) handling (depends on T015)
- [X] T032 [US3] Add boost indication (aura + speed lines) on `RunnerSprite` when `runner.boosted` (`speedMultiplier > 1`) — covers faction-segment boosts (FR-007a) and item events (FR-008)
- [X] T033 [US3] Integrate faction background assets per `contracts/assets-manifest.md` (use placeholders/color-wash where art not yet generated)

**Checkpoint**: Full atmospheric scene — climate + faction + boosts — over real data.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility, performance, art, and ship-readiness across all stories.

- [X] T034 [P] Extend reduced-motion handling to `WeatherOverlay` (static tint, no particles) and `ParallaxBackground` (no scroll) in their respective files
- [ ] T035 Add low-end degradation (reduce particle counts / parallax layers) gated by a perf/heuristic flag in `WeatherOverlay` and `ParallaxBackground` (FR-014)
- [ ] T036 Tune 2–8 lane layout (spacing/scale, no sparse/cramped extremes) and theme coherence across skins in `RaceScene`/`laneLayout` (FR-011, FR-013)
- [ ] T037 [P] Generate and drop real pixel-art assets into `public/skins/scene/` per `assets-prompts.md` (gigling-run sheet, per-faction backgrounds, track-ground, flame/snowflake accents) and remove placeholders
- [ ] T038 Run `quickstart.md` verification across cold/hot/average and 2-/8-runner recordings in `/dev/replay`, then one live race; confirm all acceptance scenarios + SC-001..SC-009
- [X] T039 `npm test` (scene logic green) and `npm run lint` clean; fix any findings
- [X] T040 Open PR `feat(007): animated race view` referencing this tasks.md (final task; keep `main` deployable)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup. BLOCKS all user stories.
- **US1 (Phase 3)**: depends on Foundational. MVP.
- **US2 (Phase 4)**: depends on US1 (renders over the scene; needs `RaceScene` HUD slot).
- **US4 (Phase 5)**: depends on US1 (camera/`navRef` live in `RaceScene`).
- **US3 (Phase 6)**: depends on US1 (layers mount in `RaceScene`).
- **Polish (Phase 7)**: depends on all targeted stories.

### User Story Dependencies

- US1 (P1): foundation only — independently testable MVP.
- US2 (P2): builds on US1's scene; independently testable (readability overlays).
- US4 (P2): builds on US1's camera; independently testable (D-pad steering). Independent of US2.
- US3 (P3): builds on US1's scene; independently testable (climate/faction/boost). Independent of US2/US4.

### Within Each Story

- Foundational: tests (T003–T006) alongside impl (T007–T010); helpers before the hook (T011).
- US1: view-model (T013) → leaf components (T014, T015) → composition (T016) → states/wiring (T017–T020).
- US3: `WeatherOverlay` (T029) before mount (T030); `ParallaxBackground` re-theme (T031) builds on US1's T015.

### Parallel Opportunities

- Foundational tests T003–T006 all [P]; impl T007–T010 all [P] (different files).
- US1 leaf components T014 and T015 [P].
- US2 `RaceHud` (T021) [P] with US1 polish.
- US3 `WeatherOverlay` (T029) [P].
- Polish T034 and T037 [P].

---

## Parallel Example: Foundational pure logic

```bash
# Tests (write first, watch them fail):
Task: "Unit test weatherForTemp in tests/unit/sceneWeather.test.ts"
Task: "Unit test factionAtPositionM in tests/unit/sceneFactionZone.test.ts"
Task: "Unit test camera helpers in tests/unit/sceneCamera.test.ts"
Task: "Unit test laneLayout in tests/unit/sceneLayout.test.ts"

# Then implementations together:
Task: "Implement weather.ts"
Task: "Implement factionZone.ts"
Task: "Implement camera.ts"
Task: "Implement layout.ts"
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Phase 1 Setup → 2. Phase 2 Foundational → 3. Phase 3 US1 → **STOP & VALIDATE** in
   `/dev/replay` → demo. This alone delivers the core "wow" (FR-001/002/003).

### Incremental Delivery

US1 (MVP) → US2 (readability) → US4 (D-pad steering) → US3 (climate/faction/boosts) → Polish.
Each story is a self-contained, demoable increment that keeps `main` deployable.

### Notes

- [P] = different files, no incomplete-task dependency.
- Verify scene-logic tests fail before implementing (T003–T006 before T007–T010).
- Commit at the end of each phase (per project commit discipline); co-author Opus 4.8.
- Missing art never blocks the build — placeholders keep the demo shippable until T037.
