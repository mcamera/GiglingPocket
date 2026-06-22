---
description: "Task list for Feature 002 — Spectator Mode"
---

# Tasks: Spectator Mode

**Input**: Design documents from `/specs/002-spectator-mode/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Unit tests are included for NON-UI logic ONLY (phase mapping, raw→domain
mappers, item-event mapping, ELO ordering, address validation), per the constitution's
Development Standards. UI screens/widgets and the REST/socket clients are exercised via
the manual quickstart demo, not unit-tested. External I/O is mocked with named fakes
(`FakeRacingApiClient`, `FakeRaceSocket`).

**Organization**: Tasks are grouped by user story. US1 (P1, race list) is the MVP and
is independently demoable. US2 (P1) is the live-race centerpiece. US3/US4 (P2) are the
roster and leaderboard. Every screen is read-only — no wallet, login, or transaction
anywhere (FR-017, Principle II).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3 / US4 (Setup, Foundational, Polish carry no story label)
- All paths are repo-root-relative and match plan.md.

## Path Conventions

Single Next.js App Router web app: `src/components/console/screens/`,
`src/components/console/race/`, `src/lib/racing/`, `src/hooks/`, `tests/unit/`,
`public/sfx/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Pull in the two new deps and assets; keep `main` deployable from the first commit.

- [x] T001 Install runtime deps `pusher-js` and `@tanstack/react-virtual` (`npm install <pkg>`) and commit the updated `package-lock.json`
- [x] T002 [P] Add three SFX assets `race-start.mp3`, `item-used.mp3`, `race-end.mp3` under `public/sfx/` (placeholder retro blips acceptable; real assets in Polish)
- [x] T003 Verify `npm run dev`, `npm run build`, `npm test`, and `npm run lint` all pass on the current tree (deployable checkpoint before any feature code)

**Checkpoint**: Deps installed, lockfile committed, SFX assets present, app still builds/tests green.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The read boundaries, shared types, normalization logic, shared gigling-detail
UI, and the home→Spectator entry that ALL user stories depend on.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

### Shell type & SFX extensions

- [x] T004 [P] Extend `ScreenId` in `src/lib/nav/intents.ts` with `spectator-menu | race-list | live-race | roster | gigling-detail | leaderboard` (no `navReducer` logic change) per contracts/internal-interfaces.md
- [x] T005 [P] Extend `SfxId` + `VALID_SFX_IDS` + the loader fetch list in `src/lib/sound/SoundEngine.ts` with `race-start | item-used | race-end`; mirror the union in `src/lib/sound/FakeSoundEngine.ts`

### REST + realtime read boundaries (src/lib/racing)

- [x] T006 [P] Create `src/lib/racing/endpoints.ts` — `RACING_BASE` + URL-encoded path builders (`races`, `race`, `raceState`, `rosterByAddress`, `giglingStats`, `eloLeaderboard`) per contracts
- [x] T007 [P] Define the `RacingApiClient` interface and `HttpRacingApiClient` (native `fetch`, `AbortSignal`, NO `Authorization` header ever) in `src/lib/racing/RacingApiClient.ts`
- [x] T008 [P] Implement `FakeRacingApiClient` in `src/lib/racing/FakeRacingApiClient.ts` (canned raw fixtures + call recording) for tests
- [x] T009 [P] Define the `RaceSocket` interface + `ConnectionState` and the `pusher-js`-backed `GigaSocketRaceSocket` (public channels only: `race-{id}`, `racing.lobby`; NO private-channel auth) in `src/lib/racing/RaceSocket.ts`
- [x] T010 [P] Implement `FakeRaceSocket` in `src/lib/racing/FakeRaceSocket.ts` (emit synthetic events, drive `state` transitions) for tests

### Pure normalization logic (src/lib/racing)

- [x] T011 [P] Implement `src/lib/racing/phase.ts` — `phaseToStatus(0..4)` and `statusLabel()`; out-of-range → `idle`
- [x] T012 [P] Implement core mappers in `src/lib/racing/mappers.ts` — `toRace`, `toGiglingSummary`, `toGigling` (tolerant of missing/extra fields, never throw, safe defaults) per data-model.md
- [x] T013 [P] Unit test `tests/unit/racePhase.test.ts` — every phase code → status, out-of-range → idle, labels
- [x] T014 [P] Unit test `tests/unit/racingMappers.test.ts` — raw → `Race`/`Gigling`/`GiglingSummary`, missing-field coercion, no-throw on malformed input

### Shared gigling-detail UI + Spectator entry

- [x] T015 [P] Create `src/components/console/race/StatBar.tsx` — Start/Speed/Stamina/Finish bars (pixel-art, theme tokens)
- [x] T016 [P] Create `src/components/console/race/GiglingRow.tsx` — compact gigling row (name, rarity, faction) reused by roster + leaderboard
- [x] T017 [US3] Create `src/components/console/screens/GiglingDetailScreen.tsx` — full stats/attributes/traits view shared by US3 + US4 (depends on T015); consumes a passed `Gigling`
- [x] T018 Create `src/components/console/screens/SpectatorMenuScreen.tsx` — submenu (Races / Roster / Leaderboard) wired to the `useConsoleInput` intent stream and focus cursor
- [x] T019 Activate Spectator in `src/lib/config/menu.ts` (`spectator` → `state: "available"`, `destination: "spectator-menu"`; `player` stays coming-soon) and route `spectator-menu` + its three destinations in `src/components/console/ConsoleShell.tsx`

**Checkpoint**: Home → Spectator submenu navigates; boundaries/mappers exist and their
unit tests pass; shared detail view renders from a sample `Gigling`. No story screen yet.

---

## Phase 3: User Story 1 — Discover and Browse Active Races (Priority: P1) 🎯 MVP

**Goal**: A wallet-free lobby showing all current races with status + participant count,
navigable into a race.

**Independent Test**: Fresh session, no wallet → Spectator → Races shows real races with
status (Open / In Progress / Resolved) and counts; empty state when none; selecting a
race navigates to its detail (FR-001/FR-002/FR-003).

### Implementation for User Story 1

- [x] T020 [P] [US1] Create `src/hooks/useRaceList.ts` — fetch `listRaces` via `RacingApiClient`, normalize with `toRace`, refresh on `RaceSocket.subscribeLobby` snapshots/updates, expose `loading | ready | empty | error`
- [x] T021 [P] [US1] Create `src/components/console/race/RaceCard.tsx` — one lobby row: status label (via `statusLabel`), participant count, focus styling
- [x] T022 [US1] Create `src/components/console/screens/RaceListScreen.tsx` — render race cards from `useRaceList`, friendly empty state, error state; D-pad focus + A to open a race (depends on T020, T021)
- [x] T023 [US1] Wire `spectator-menu` "Races" → `race-list`, and `race-list` item activation → `live-race` (pass selected race id) in `src/components/console/ConsoleShell.tsx`; play navigate/confirm SFX on transitions

**Checkpoint**: US1 fully functional and demoable on its own — the MVP slice.

---

## Phase 4: User Story 2 — Watch a Race Live (Priority: P1)

**Goal**: Realtime race viewer with positions/phase, boost/sabotage toasts + SFX, race
start/end SFX, final standings, and graceful degradation on a dropped connection.

**Independent Test**: Enter an in-progress race → positions update < 3s with no manual
refresh; a boost/sabotage shows a toast + plays `item-used` < 3s; race-start/race-end
SFX play; resolved race shows static standings; killing the network keeps last-known
state + "reconnecting" then recovers (FR-004–FR-009, SC-002/SC-003, edge cases).

### Implementation for User Story 2

- [x] T024 [P] [US2] Add `toItemEvent(raw)` to `src/lib/racing/mappers.ts` — `item-submitted` → `ItemEvent | null`; `kind: "sabotage"` only when a target is present, else `"boost"`
- [x] T025 [P] [US2] Unit test `tests/unit/itemEvent.test.ts` — boost vs sabotage classification, null on non-item payloads, de-dupe key/`at` fields
- [x] T026 [US2] Create `src/hooks/useLiveRace.ts` — FIRST verify against a live race which phase code carries `tick-advanced`/position updates and item events; treat THAT phase as "in-progress" (adjust `phaseToStatus`/T011 if it is not phase 2). Then: socket-first via `subscribeRace`, REST `getRaceState` poll fallback + last-known-state on drop (uses `state`/`onStateChange`), collect/expire `ItemEvent`s, handle phase transitions in place (`open → in-progress → resolved`, not just to resolved) (research D6)
- [x] T027 [P] [US2] Create `src/components/console/race/RaceTrack.tsx` — gigling positions/phase progression, leader highlight
- [x] T028 [P] [US2] Create `src/components/console/race/ItemEventToast.tsx` — boost/sabotage overlay, auto-expire, distinct boost vs sabotage styling
- [x] T029 [US2] Create `src/components/console/screens/LiveRaceScreen.tsx` — compose `RaceTrack` + `ItemEventToast` from `useLiveRace`; render THREE states: "open/waiting to start" (entered giglings, no positions), live (in-progress), and static standings (resolved); auto-transition open→live→resolved in place; fetch full race detail via `getRace` for the standings/header; "reconnecting" indicator (depends on T026, T027, T028)
- [x] T030 [US2] Fire SFX from `LiveRaceScreen`: `race-start` (FR-008), `item-used` per `ItemEvent` (FR-007), `race-end` on resolution (FR-008)

**Checkpoint**: US1 + US2 both work independently; the live centerpiece is demo-ready and resilient.

---

## Phase 5: User Story 3 — View Any Address's Gigling Roster (Priority: P2)

**Goal**: Look up any wallet address and browse its full roster smoothly at 100+ giglings.

**Independent Test**: Enter a known multi-gigling address → all giglings show name +
Start/Speed/Stamina/Finish + rarity + faction + traits; 100+ scrolls with no jank/blank
rows; empty-but-valid address → empty state; malformed → error; tap → detail
(FR-010–FR-014, SC-004).

### Implementation for User Story 3

- [x] T031 [US3] SPIKE (gates the rest of US3): confirm a PUBLIC, no-auth endpoint returns the giglings OWNED by an arbitrary address with full attributes (stats/rarity/faction/traits). Probe `GET /races/{address}` and `GET /pets/stats?ids=` against real data; record the working request as a comment in `src/lib/racing/endpoints.ts`. If NONE is wallet-free, STOP and apply the U1 fallback (derive roster from observed race participants, or switch US3 to gigling-id lookup) before T034/T035. Hard gate: no `Authorization` header (Principle II).
- [x] T032 [P] [US3] Implement `src/lib/racing/address.ts` — `checkAddress(input)` → `{ ok:true, normalized } | { ok:false, reason:"empty"|"format" }`; validation short-circuits before any fetch
- [x] T033 [P] [US3] Unit test `tests/unit/address.test.ts` — empty/whitespace, wrong length, missing/`!0x`, valid → normalized
- [x] T034 [US3] Create `src/hooks/useRoster.ts` — validate via `checkAddress` first, fetch via the T031-confirmed endpoint, normalize with `toGigling`, expose `loading | ready | empty | invalid | error`
- [x] T035 [US3] Create `src/components/console/screens/RosterScreen.tsx` — address input field (intent-model-friendly), `@tanstack/react-virtual` windowed list of `GiglingRow`, all five state branches; A on a row → `gigling-detail` (depends on T034, T016)
- [x] T036 [US3] Wire `spectator-menu` "Roster" → `roster`, and `roster` row activation → `gigling-detail` (pass `Gigling`) in `src/components/console/ConsoleShell.tsx`

**Checkpoint**: US1 + US2 + US3 work independently; large rosters are smooth.

---

## Phase 6: User Story 4 — Browse the ELO Leaderboard (Priority: P2)

**Goal**: ELO-ranked leaderboard, tap any entry to open the shared gigling detail.

**Independent Test**: Open Leaderboard → giglings in descending ELO with name + rank +
score; tap a row → same `GiglingDetailScreen` with correct data; load failure → friendly
error, rest of app usable (FR-015/FR-016).

### Implementation for User Story 4

- [x] T037 [P] [US4] Implement `src/lib/racing/leaderboard.ts` — `rankByElo(rows)` → ELO-descending, stable tiebreak by id, contiguous 1-based rank
- [x] T038 [P] [US4] Unit test `tests/unit/leaderboardOrder.test.ts` — descending order, deterministic tiebreak, rank contiguity
- [x] T039 [US4] Create `src/hooks/useLeaderboard.ts` — fetch `getEloLeaderboard`, map to `LeaderboardRow[]` via `toGiglingSummary` + `rankByElo`, expose `loading | ready | error`
- [x] T040 [US4] Create `src/components/console/screens/LeaderboardScreen.tsx` — ranked rows (rank + name + ELO), error state; A on a row fetches `getGiglingStats` → `gigling-detail` (depends on T039, T016)
- [x] T041 [US4] Wire `spectator-menu` "Leaderboard" → `leaderboard`, and row activation → `gigling-detail` in `src/components/console/ConsoleShell.tsx`

**Checkpoint**: All four spectator screens independently functional, all wallet-free.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Identity continuity, resilience polish, and ship.

- [x] T042 [P] Identity pass: confirm chassis/pixel font/focus cursor/palette tokens match P1 across all four screens in both 16-bit and DMG themes (FR-018, SC-006)
- [x] T043 [P] Replace placeholder SFX in `public/sfx/` with final `race-start`/`item-used`/`race-end` assets; verify levels through the master gain bus
- [x] T044 Responsive check 320–1920px for race list, live race, roster, leaderboard (no overflow/clipping inside the chassis screen)
- [x] T045 Resilience pass: verify dropped-socket → last-known-state + "reconnecting" + poll recovery on `LiveRaceScreen`, and abort-on-unmount/re-query for all hooks
- [x] T046 Run the quickstart.md demo path end-to-end on real Gigaverse data with zero wallet interaction; assert time from Home to a live race view is < 30s on throttled 4G (SC-001); confirm `npm test && npm run lint` green and `main`-deployable
- [x] T047 Open PR `feat(002): spectator mode` to `main`; body references this tasks.md (constitution Git workflow)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (Phase 3–6)**: All depend on Foundational completion.
  - US1 (P1) is the MVP. US2 (P1) is the centerpiece. US3/US4 (P2) follow.
  - After Foundational, stories can proceed in parallel (if staffed) or in priority order.
- **Polish (Phase 7)**: Depends on the desired stories being complete.

### User Story Dependencies

- **US1 (Race list)**: After Foundational. No dependency on other stories.
- **US2 (Live race)**: After Foundational. Receives a race id from US1's list in the demo
  flow, but is independently testable by deep-linking a known in-progress race id.
- **US3 (Roster)**: After Foundational. The T031 SPIKE gates T034/T035 — if no public
  owned-by-address endpoint exists, the roster source is re-scoped before any roster code
  is written (Principle II). Reuses the shared `GiglingDetailScreen` (T017) and `GiglingRow`
  (T016) from Foundational; otherwise independent.
- **US4 (Leaderboard)**: After Foundational. Reuses `GiglingDetailScreen`/`GiglingRow`;
  otherwise independent.

### Within Each User Story

- Pure logic + its unit test before the hook; hook before the screen; screen before nav wiring.
- US3 only: the T031 endpoint SPIKE runs before the roster hook/screen (it can change the data source).
- Each story complete before moving to the next priority.

### Parallel Opportunities

- Setup: T002 ∥ (T001 must land first for installs).
- Foundational: T004–T016 are largely independent files — most `[P]` can run together;
  T017 depends on T015; T019 depends on T004 + T018 + the menu/routing being in place.
- Within a story, tasks marked `[P]` touch different files (e.g. hook vs widget) and can run together.
- Different stories can be built in parallel once Foundational is done.

---

## Parallel Example: Foundational boundaries

```bash
# Boundaries, types, and pure logic are independent files — run in parallel:
Task: "Extend ScreenId in src/lib/nav/intents.ts"
Task: "Define RacingApiClient + HttpRacingApiClient in src/lib/racing/RacingApiClient.ts"
Task: "Define RaceSocket + GigaSocketRaceSocket in src/lib/racing/RaceSocket.ts"
Task: "Implement phase.ts in src/lib/racing/phase.ts"
Task: "Implement core mappers in src/lib/racing/mappers.ts"
```

## Parallel Example: User Story 2

```bash
# Pure logic + its test + presentational widgets are independent:
Task: "Add toItemEvent to src/lib/racing/mappers.ts"
Task: "Unit test tests/unit/itemEvent.test.ts"
Task: "Create RaceTrack.tsx"
Task: "Create ItemEventToast.tsx"
# Then useLiveRace.ts, then LiveRaceScreen.tsx, then SFX wiring.
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1: Setup → 2. Phase 2: Foundational (CRITICAL — blocks all) →
3. Phase 3: US1 race list → 4. **STOP and VALIDATE** the lobby on real data, wallet-free →
5. Deploy/demo: a working, polished spectator lobby is already a submittable slice
   (Principle II — Spectator stands alone).

### Incremental Delivery

1. Setup + Foundational → entry + boundaries ready.
2. US1 race list → demo (MVP).
3. US2 live race → demo (the centerpiece — biggest judging impact).
4. US3 roster → demo.
5. US4 leaderboard → demo.
6. Polish → PR to `main`. Each story adds value without breaking the previous.

---

## Notes

- `[P]` tasks = different files, no dependencies.
- `[Story]` label maps a task to its user story for traceability (Setup/Foundational/Polish carry none).
- Every screen is read-only: no wallet, JWT, signing, or contract write anywhere (hard gate II).
- Real Gigaverse data only in the app/demo; fakes live solely in `tests/` (hard gate IV).
- Commit at the end of each phase (constitution + project commit discipline); co-author Sonnet 4.6.
- Keep `main` deployable at every checkpoint (hard gate VI).
- Stop at any checkpoint to validate a story independently.
