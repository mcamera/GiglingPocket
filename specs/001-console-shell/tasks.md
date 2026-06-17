---
description: "Task list for Feature 001 — Console Shell"
---

# Tasks: Console Shell

**Input**: Design documents from `/specs/001-console-shell/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Unit tests are included for NON-UI logic ONLY (navReducer, SoundSetting/gain,
PreferenceStore), per the constitution's Development Standards. UI components are NOT
unit-tested.

**Organization**: Tasks are grouped by user story. US1 (P1) is the MVP and is
independently demoable on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3 (Setup, Foundational, Polish carry no story label)
- All paths are repo-root-relative and match plan.md.

## Path Conventions

Single Next.js App Router web app: `src/app/`, `src/components/console/`, `src/lib/`,
`src/hooks/`, `tests/unit/`, `public/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization; keep `main` deployable from the first commit.

- [X] T001 Scaffold a Next.js (App Router) + TypeScript app at the repo root (src dir, ESLint), keeping existing files (ROADMAP.md, specs/, .specify/, LICENSE); ensure `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` exist
- [X] T002 Install and configure Tailwind CSS (`tailwind.config.ts`, `postcss.config.mjs`, Tailwind layers in `src/app/globals.css`)
- [X] T003 [P] Configure Prettier + ESLint defaults and add `format`/`lint` scripts in `package.json`
- [X] T004 [P] Set up Vitest with a single `npm test` script and `vitest.config.ts` (node + jsdom envs as needed)
- [X] T005 Update root `.gitignore` for Next.js + npm + Serwist: STOP ignoring `package-lock.json`; keep `node_modules/`, `.next/`, `out/`, `.env*`; ADD `public/sw.js`, `public/swe-worker-*.js`, `/coverage`, `.vercel`
- [X] T006 Run `npm install`, then commit the generated `package-lock.json` (now tracked)
- [X] T007 Verify `npm run dev`, `npm run build`, and `npm test` all succeed on the empty scaffold (deployable checkpoint)

**Checkpoint**: App builds, runs, tests run, lockfile tracked, gitignore correct.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Boundaries, theme system, PWA, and assets that ALL user stories depend on.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

### Boundary types & contracts (src/lib)

- [X] T008 [P] Define input/screen types in `src/lib/nav/intents.ts` (`InputIntent`, `ScreenId`, `NavState`) per contracts/internal-interfaces.md
- [X] T009 [P] Implement the pure `navReducer` in `src/lib/nav/navReducer.ts` (clamped focus movement, A activates, B pops stack, focus restore, Start pushes `settings`, Select leaves state unchanged) per data-model.md
- [X] T010 [P] Define `SfxId` and the `SoundEngine` interface in `src/lib/sound/SoundEngine.ts` (Web Audio impl: unlock-on-gesture, master GainNode, preload buffers, `setGain` clamp, silent no-op before unlock)
- [X] T011 [P] Implement `FakeSoundEngine` in `src/lib/sound/FakeSoundEngine.ts` (records play/gain calls) for tests
- [X] T012 [P] Implement `PreferenceStore` in `src/lib/prefs/PreferenceStore.ts` (localStorage, defaults `{16bit, muted:false, volume:0.6}`, corrupt/out-of-range coercion) per contracts
- [X] T013 [P] Implement `FakePreferenceStore` in `src/lib/prefs/FakePreferenceStore.ts` (in-memory) for tests
- [X] T014 [P] Define theme tokens + apply/persist helpers in `src/lib/theme/theme.ts` (`16bit`/`dmg`, `data-theme` application)
- [X] T015 [P] Define the static `MenuEntry` list in `src/lib/config/menu.ts` (Spectator=coming-soon, Player=coming-soon, Settings=available)

### Foundational unit tests (non-UI logic)

- [X] T016 [P] Unit tests for `navReducer` in `tests/unit/navReducer.test.ts` (clamp at ends, A push, B pop/no-op on home, focus restore, Start pushes `settings`/no-op when already there, Select leaves state unchanged)
- [X] T017 [P] Unit tests for sound setting/gain in `tests/unit/soundSetting.test.ts` (volume clamp 0..1, mute independent of volume, effective gain)
- [X] T018 [P] Unit tests for `PreferenceStore` in `tests/unit/preferenceStore.test.ts` (defaults, partial write merge, corrupt JSON → defaults)

### Theme system, app shell root, PWA, assets

- [X] T019 Define CSS custom properties for both themes in `src/app/globals.css` and map them to Tailwind tokens in `tailwind.config.ts` (semantic classes like `bg-screen`, `text-ink`)
- [X] T020 Set up the root `src/app/layout.tsx`: `<html data-theme>` with a pre-hydration inline script that applies the persisted theme before paint (no flash)
- [X] T021 [P] Self-host the pixel font in `public/fonts/` and wire it via `next/font/local` in the layout
- [X] T022 [P] Add PWA install metadata: `public/manifest.webmanifest` + icons in `public/icons/` (192/512 + maskable), `display: standalone`, theme color, linked from the layout
- [X] T023 Add Serwist service worker: `src/app/sw.ts` and `@serwist/next` wiring in `next.config.ts` for an offline-navigable precached app shell

**Checkpoint**: Boundaries + tests green; themed empty app shell builds, installs, and loads offline. User stories can now begin.

---

## Phase 3: User Story 1 - Power on and explore the console (Priority: P1) 🎯 MVP

**Goal**: A visitor boots into the console and navigates the home menu by keyboard or
on-screen controls, with a visible focus cursor and per-interaction SFX.

**Independent Test**: Load app → boot plays → home screen → navigate with arrows AND
on-screen D-pad/A/B → focus always visible, each interaction sounds. No network/account.

- [ ] T024 [US1] Implement `useConsoleInput` in `src/hooks/useConsoleInput.ts`: normalize keyboard (arrows/Enter/Escape) AND on-screen button taps into one `InputIntent` stream; first intent calls `SoundEngine.unlock()`
- [ ] T025 [US1] Implement `useSound` in `src/hooks/useSound.ts`: construct/provide `SoundEngine`, bind effective gain to the current `SoundSetting`, expose `play(SfxId)`
- [ ] T026 [P] [US1] Build `FocusCursor` in `src/components/console/FocusCursor.tsx` (always-visible focus indicator styling)
- [ ] T027 [P] [US1] Build `Chassis` in `src/components/console/Chassis.tsx`: device frame, screen-viewport slot, D-pad + A/B/Start/Select bound to `useConsoleInput.buttonHandlers`
- [ ] T028 [P] [US1] Build `BootSequence` in `src/components/console/BootSequence.tsx`: splash + boot SFX (after unlock), reduced-motion static fallback, reveal home within a few seconds
- [ ] T029 [US1] Build `HomeScreen` in `src/components/console/screens/HomeScreen.tsx`: render `MenuEntry` list, drive selection from `NavState.focusIndex`, play navigate SFX on move
- [ ] T030 [US1] Compose `ConsoleShell` in `src/components/console/ConsoleShell.tsx`: own `navReducer` state, route boot→home, wire input→reducer→SFX, mount Chassis + active screen (Start/Select are safe no-ops until US3 wires Settings + theme toggle)
- [ ] T031 [US1] Mount `ConsoleShell` in `src/app/page.tsx`
- [ ] T032 [US1] Manual verification against quickstart.md steps 1–3 (boot, keyboard nav, on-screen nav parity) + deployable checkpoint

**Checkpoint**: US1 is fully functional and demoable on its own — this is the MVP.

---

## Phase 4: User Story 2 - Reach the modes that are coming later (Priority: P2)

**Goal**: Selecting a not-yet-built mode opens a tasteful "coming soon" screen; Back
returns to the home menu with focus restored.

**Independent Test**: From home, open Spectator/Player → coming-soon blurb appears →
Back → home with prior entry focused. No dead ends or errors.

- [ ] T033 [P] [US2] Build `ComingSoonScreen` in `src/components/console/screens/ComingSoonScreen.tsx`: parameterized by originating mode, short future-purpose blurb, retro styling
- [ ] T034 [US2] Wire coming-soon routing in `src/components/console/ConsoleShell.tsx`: `available`→real screen, `coming-soon`→ComingSoonScreen; confirm B-pop restores home focus (data-model focus-restore)
- [ ] T035 [US2] Manual verification against quickstart.md step 4 (coming-soon + back) + deployable checkpoint

**Checkpoint**: US1 + US2 both work independently.

---

## Phase 5: User Story 3 - Make it mine: theme and sound settings (Priority: P3)

**Goal**: In Settings, switch 16-bit↔DMG instantly and control mute/volume; both
choices persist across reloads.

**Independent Test**: Settings → toggle DMG (instant recolor, no reload) → mute (silent)
→ set volume (SFX return) → reload → choices remembered.

- [ ] T036 [US3] Implement `useTheme` in `src/hooks/useTheme.ts`: read/apply `data-theme` from `PreferenceStore`, toggle 16-bit↔DMG instantly, persist
- [ ] T037 [US3] Extend `useSound` persistence binding so mute/volume changes write through `PreferenceStore`
- [ ] T038 [US3] Build `SettingsScreen` in `src/components/console/screens/SettingsScreen.tsx`: theme toggle (DMG opt-in) + mute toggle + volume control, all navigable via console input
- [ ] T039 [US3] Wire the home `Settings` entry (`available`) to `SettingsScreen` in `src/components/console/ConsoleShell.tsx`; wire the `Start` shortcut to reach Settings and the `Select` intent to `useTheme.toggle()` (theme side effect) per FR-018
- [ ] T040 [US3] Manual verification against quickstart.md steps 5–7 (theme, sound, persistence) + deployable checkpoint

**Checkpoint**: All three user stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final hardening across the whole shell.

- [ ] T041 [P] Responsive/touch pass: chassis scales 320px→1920px with no clipped controls; touch taps work (quickstart steps 8, 10)
- [ ] T042 [P] Reduced-motion + autoplay-block audit: no console errors when audio is blocked; reduced-motion path verified (quickstart steps 9, 11; SC-009)
- [ ] T043 [P] PWA install + offline verification on a mobile browser (quickstart steps 8–9; SC-006/SC-007)
- [ ] T044 [P] Accessibility/legibility pass: focus visibility, contrast in both themes, pixel-font readability
- [ ] T045 Deploy to Vercel and confirm the hosted demo runs the full quickstart path end-to-end

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (P1)** → no deps; first.
- **Foundational (P2)** → depends on Setup; **BLOCKS all user stories**.
- **User Stories (P3–P5)** → all depend on Foundational. US1 is the MVP; US2 and US3
  build on US1's `ConsoleShell` routing but are independently testable increments.
- **Polish (P6)** → after the desired user stories are complete.

### User story dependencies

- **US1 (P1)**: needs only Foundational. Delivers the MVP.
- **US2 (P2)**: needs the `ConsoleShell` routing from US1 to mount the coming-soon screen.
- **US3 (P3)**: needs the `ConsoleShell` routing from US1; persistence boundary already
  exists from Foundational.

### Within a story

- Hooks/wiring before the screens that consume them; `ConsoleShell` composition last in US1.

---

## Parallel Execution Examples

**Foundational boundaries (all different files):**

```
T008 intents.ts · T010 SoundEngine.ts · T012 PreferenceStore.ts · T014 theme.ts · T015 menu.ts
T011 FakeSoundEngine.ts · T013 FakePreferenceStore.ts
T016/T017/T018 unit tests
```

**US1 independent components:**

```
T026 FocusCursor.tsx · T027 Chassis.tsx · T028 BootSequence.tsx   (then T029→T030→T031)
```

---

## Implementation Strategy

### MVP first (US1 only)

1. Phase 1 Setup → 2. Phase 2 Foundational → 3. Phase 3 US1 → **STOP & demo the MVP**
   (boot → navigate → SFX), deploy to Vercel.

### Incremental delivery

Add US2 (coming-soon) → demo. Add US3 (settings/theme/sound) → demo. Then Phase 6
polish. Each increment keeps `main` deployable and matches a slice of quickstart.md.

---

## Notes

- [P] = different files, no incomplete dependencies.
- Tests cover only non-UI logic (T016–T018); UI components are verified manually via
  quickstart.md.
- Commit at each checkpoint; never leave `main` unbuildable (constitution Principle VI).
- Total: 45 tasks — Setup 7, Foundational 16, US1 9, US2 3, US3 5, Polish 5.
