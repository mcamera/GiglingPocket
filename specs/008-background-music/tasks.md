# Tasks: Background Music

**Input**: Design documents from `/specs/008-background-music/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Per the constitution (Development Standards → Tests), only critical
NON-UI logic is tested. This feature includes two unit-test tasks
(`musicContext` mapping, `musicMuted` prefs). UI components (SettingsScreen,
LiveRaceScreen, ConsoleShell wiring) are verified manually via quickstart.md.

**Organization**: Tasks are grouped by user story to enable independent
implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Single Next.js web app. Source under `src/`, tests under `tests/unit/`, audio
assets under `public/music/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm prerequisites for all stories.

- [X] T001 Verify the three source tracks exist and play: `public/music/menu.mp3`, `public/music/race.mp3`, `public/music/final-standings.mp3`.

**Checkpoint**: Assets present — foundational work can begin.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core audio modules and preference schema that ALL user stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T002 [P] Create `src/lib/sound/musicContext.ts`: export `MusicTrackId` (`"menu" | "race" | "final-standings"`), `RacePhase` (`"racing" | "standings"`), the track→file map (`/music/<id>.mp3`), and the pure function `musicContextFor(screen: ScreenId, racePhase: RacePhase): MusicTrackId | null` per data-model.md (live-race+racing→race, live-race+standings→final-standings, boot→null, all other screens→menu).
- [X] T003 [P] Extend `src/lib/prefs/PreferenceStore.ts`: add `musicMuted: boolean` to `StoredPrefs.sound`; set `DEFAULTS.sound = { muted: false, musicMuted: false, volume: 0.6 }`; update `parsePrefs` to default `musicMuted` to `false` when absent/non-boolean (backward compatible); keep `muted`/`volume` semantics unchanged.
- [X] T004 Implement `src/lib/sound/MusicEngine.ts` per contracts/music-engine.md: WebAudio engine with its own `AudioContext` + dedicated music `GainNode`; `unlock()`, `isUnlocked`, `current`, `setTrack(id|null)` (gapless `AudioBufferSourceNode.loop`, no-op when `id===current`, intent remembered before unlock, missing/failed buffer = silent + never throws), `setGain(musicMuted, volume)` (gain = musicMuted?0:clamp(volume); does not stop `current`). Do NOT modify `src/lib/sound/SoundEngine.ts`.
- [X] T005 [P] Create `src/lib/sound/FakeMusicEngine.ts` implementing the `MusicEngine` interface as a test double: `isUnlocked`, `current`, `trackHistory`, `gainHistory`, and a `reset()`; `unlock()` flips unlocked + applies last desired; `setTrack` records + (if unlocked) sets `current`; `setGain` records.

**Checkpoint**: Engine, context mapping, prefs schema, and fake ready — user stories can proceed.

---

## Phase 3: User Story 1 - Contextual background music that follows game state (Priority: P1) 🎯 MVP

**Goal**: Looping menu/race/final-standings tracks that switch automatically with game state and resume the menu track on return.

**Independent Test**: PRESS START → menu track loops; open a live race/replay → race track; finish → FINAL STANDINGS → final-standings track; B back to a menu → menu track resumes; intra-menu navigation does not restart the track.

### Tests for User Story 1

- [X] T006 [P] [US1] Add `tests/unit/musicContext.test.ts`: assert `musicContextFor` for every `ScreenId` and both `RacePhase` values (live-race racing→race, live-race standings→final-standings, boot→null, every other screen→menu).

### Implementation for User Story 1

- [X] T007 [US1] Create `src/hooks/useBackgroundMusic.ts`: owns a single `MusicEngine` instance (ref), exposes `unlock()` and `setContext(track: MusicTrackId | null)`; calls `engine.setTrack` only when the track changes; syncs `engine.setGain(musicMuted, volume)` from prefs (mirrors `useSound` pattern).
- [X] T008 [US1] Wire music into `src/components/console/ConsoleShell.tsx`: instantiate the music hook; in `handleStart` call music `unlock()` alongside SFX `unlock()`; track a `racePhase` state; compute `musicContextFor(navState.screen, racePhase)` and pass it to `setContext` whenever it changes.
- [X] T009 [US1] Emit race phase from `src/components/console/screens/LiveRaceScreen.tsx`: add an optional `onPhaseChange?(phase: "racing" | "standings")` prop and fire it from a `useEffect` keyed on the existing scene/standings state (`sceneActive` vs `done && standingsReady`/resolved|cancelled); pass the handler down from `ConsoleShell` to set `racePhase`.

**Checkpoint**: US1 fully functional and demoable on its own — this is the MVP.

---

## Phase 4: User Story 2 - Independent mute controls for music and SFX (Priority: P2)

**Goal**: SETTINGS exposes independent MUSIC and SFX mute toggles (covering music-only, SFX-only, mute-all), persisted across sessions.

**Independent Test**: SETTINGS → MUSIC OFF silences music while blips play; SFX OFF silences blips while music plays; both OFF = silence; reload restores choices.

### Tests for User Story 2

- [X] T010 [P] [US2] Add `tests/unit/musicPrefs.test.ts`: `musicMuted` defaults to `false` on legacy/missing blob; round-trips through `write`/`read`; `muted` (SFX) semantics unchanged. Confirm existing `tests/unit/soundSetting.test.ts` still passes.

### Implementation for User Story 2

- [X] T011 [US2] Update `src/components/console/screens/SettingsScreen.tsx` per contracts/audio-preferences.md: replace the single MUTE row with **MUSIC** and **SFX** rows; export `SETTINGS_ITEMS = ["THEME","MUSIC","SFX","VOLUME"]`; add `onToggleMusicMute` prop and `musicMuted` to the `sound` prop type; render audibility labels (`MUSIC ON` ⇔ `musicMuted===false`, `SFX ON` ⇔ `muted===false`); map focus index 1→MUSIC, 2→SFX, 3→VOLUME in `handleA`.
- [X] T012 [US2] Update `src/components/console/ConsoleShell.tsx`: change `screenDefaults("settings")` `focusCount` to 4; add `handleToggleMusicMute` (mirror `handleToggleMute` on `musicMuted`, persist, update `soundState`, play `confirm`); on any change to `muted`/`musicMuted`/`volume` call both `soundEngine.setGain(muted, volume)` (existing) and the music hook's gain sync (`setGain(musicMuted, volume)`); pass `onToggleMusicMute` and `musicMuted` to `SettingsScreen`.

**Checkpoint**: US1 + US2 — full contextual music with independent mute controls.

---

## Phase 5: User Story 3 - Reduced audio download size (Priority: P3)

**Goal**: `menu.mp3` and `race.mp3` shipped under 1MB without obvious fidelity loss.

**Independent Test**: `ls -l public/music/{menu,race}.mp3` → each < 1MB; listen for no obvious degradation.

- [X] T013 [US3] Re-encode `public/music/menu.mp3` and `public/music/race.mp3` with `ffmpeg -codec:a libmp3lame -b:a 96k -ar 44100` (in place). *(Done: menu 1.69MB→0.91MB, race 1.07MB→0.50MB.)*
- [X] T014 [US3] Verify both shipped files are < 1MB and do a listening check during menu and race playback; if fidelity is poor, bump to 112 kbps (still < 1MB) and re-verify.

**Checkpoint**: All three user stories complete.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T015 [P] Confirm music files are NOT force-precached in `src/app/sw.ts` (rely on `defaultCache` runtime caching); keep PWA install light (research R6).
- [X] T016 Run `npm test && npm run lint` — all green, including the untouched `tests/unit/soundSetting.test.ts`.
- [ ] T017 Full manual QA walkthrough per quickstart.md steps 1–9 (context transitions, mute combinations, persistence, file sizes).
- [ ] T018 Open PR `feat(008): background music` into `main`, body referencing this tasks.md (per constitution Git Workflow); commit messages co-authored by Opus 4.8.

---

## Dependencies & Execution Order

- **Setup (Phase 1)** → **Foundational (Phase 2)** blocks everything.
- **US1 (Phase 3)** depends on Foundational (musicContext, MusicEngine, FakeMusicEngine). MVP.
- **US2 (Phase 4)** depends on Foundational (prefs `musicMuted`) and on US1's ConsoleShell music wiring (engine instance + gain sync to extend).
- **US3 (Phase 5)** is independent (assets only); T013 already done.
- **Polish (Phase 6)** after all stories.

```
Setup ─ Foundational ─┬─ US1 (P1, MVP) ─ US2 (P2) ─┐
                      └─ US3 (P3, independent) ─────┴─ Polish
```

## Parallel Opportunities

- Phase 2: T002, T003, T005 are `[P]` (different files); T004 (MusicEngine) can proceed alongside but is the critical path.
- T006 `[P]` (US1 test) and T010 `[P]` (US2 test) are independent of each other.
- US3 (T013/T014) and Phase 6 T015 can run in parallel with US1/US2 code.

## Implementation Strategy

- **MVP = Phase 1 + 2 + 3 (US1)**: delivers the complete, demoable contextual
  looping music — the core of the feature.
- **Increment 2 = US2**: adds the SETTINGS mute controls.
- **Increment 3 = US3 + Polish**: asset size already met (T013 done); finish
  verification, caching check, tests, manual QA, and PR.

## Task Summary

- **Total**: 18 tasks (1 already done — T013)
- **US1 (P1, MVP)**: 4 tasks (T006–T009)
- **US2 (P2)**: 3 tasks (T010–T012)
- **US3 (P3)**: 2 tasks (T013–T014)
- **Setup/Foundational/Polish**: 9 tasks (T001–T005, T015–T018)
