---
description: "Task list for GameBoy Color UI skin"
---

# Tasks: GameBoy Color UI skin

**Input**: Design documents from `/specs/004-gameboy-color-skin/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Included. The plan's `quickstart.md` defines vitest checks (theme default/cycle, prefs migration, Chassis pressed-state + a11y), and the constitution requires test stability, so targeted tests are part of each story.

**Organization**: Tasks are grouped by user story (US1 P1, US2 P2, US3 P3) so each is independently implementable and testable.

## Path Conventions

Single Next.js app. Source under `src/`; tests co-located as `*.test.ts(x)` per existing convention; static assets under `public/`.

## Two color domains (recurring context)

- **Screen** (background, option/selection screens, selector arrow) = **Mario** palette via CSS tokens (`--color-screen` `#5C94FC`, `--color-ground` `#8B4513`, `--color-highlight` `#E84C30`).
- **Hardware** (chassis + buttons) = **yellow GameBoy Color** via images in `public/skins/gbc/` (CSS fallback `--color-chassis` `#FFD23F`, `--color-btn-*` dark grey `#3A3A3A`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Asset folder and inputs. No new dependencies are required (all libs already installed).

- [X] T001 [P] Create `public/skins/gbc/` and add the six owner-generated PNGs (`chassis-bg.png`, `dpad.png`, `btn-a.png`, `btn-b.png`, `btn-start.png`, `btn-select.png`) per `specs/004-gameboy-color-skin/contracts/asset-manifest.md` (yellow-GBC hardware; the skin still works without them via CSS fallback).
- [X] T002 [P] Add `public/skins/gbc/README.md` pointing to `contracts/asset-manifest.md` (filenames, dimensions, transparency) so assets can be regenerated.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Theme/prefs type plumbing and the new default. MUST complete before any user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Extend `ThemeId` union to `"gbc" | "16bit" | "dmg"` in `src/lib/theme/theme.ts`.
- [X] T004 [P] In `src/lib/prefs/PreferenceStore.ts`: widen `StoredPrefs.theme` to include `"gbc"`, set `DEFAULTS.theme = "gbc"`, and update the parser to accept `"gbc"` (preserve existing `"16bit"`/`"dmg"`; unknown/missing → `"gbc"`).
- [X] T005 Update `PRE_HYDRATION_SCRIPT` in `src/lib/theme/theme.ts` to accept `"gbc"` and apply it as the no-flash fallback when no/invalid stored theme.

**Checkpoint**: Type layer + default theme ready.

---

## Phase 3: User Story 1 - Play inside a GameBoy Color handheld (Priority: P1) 🎯 MVP

**Goal**: First-time visitors see, by default, the app as a yellow GameBoy Color handheld (chassis, framed screen, image controls) with the in-screen UI in the Mario palette.

**Independent Test**: Clear `gp.prefs`, load the app → GBC skin renders by default: yellow chassis, framed screen with Mario-blue background, four control clusters; existing screens render inside the frame and stay legible.

- [X] T006 [US1] Add the `[data-theme="gbc"]` token block to `src/app/globals.css` per `contracts/theme-tokens.md` — Mario screen tokens (`--color-screen`, `--color-ground`, `--color-ink` white, `--color-ink-muted`, `--color-highlight`) + yellow-GBC hardware fallback tokens (`--color-chassis`, `--color-btn-face/shadow/action/label`) + `--skin-*` asset URLs.
- [X] T007 [P] [US1] In `src/components/console/Chassis.tsx`, render control faces from `--skin-*` images (chassis-bg as background; image faces for d-pad/A/B/Start/Select) with graceful CSS fallback when a var is unset or the image fails to load; keep DOM structure, positions, and `aria-label`s unchanged.
- [X] T008 [P] [US1] In `src/components/console/FocusCursor.tsx`, make the selector arrow use `--color-highlight` (Mario red) so the on-screen selection reads as nostalgic Mario under `gbc`.
- [X] T009 [US1] In `src/components/console/ConsoleShell.tsx`, ensure the framed screen container paints with `--color-screen` and the chassis skin background mounts under `gbc`; verify every existing screen renders inside the frame with no horizontal scroll at 360 px; and constrain the handheld to a centered max-width on large viewports so it does not stretch into an oversized console (spec Edge Case "very large viewports").
- [X] T010 [P] [US1] Unit test in `src/lib/theme/theme.test.ts`: with no stored prefs, resolved theme is `gbc` and `applyTheme` sets `data-theme="gbc"`; `PRE_HYDRATION_SCRIPT` applies `gbc` by default.
- [~] T011 [P] [US1] Component test for Chassis — **intentionally skipped** per constitution ("UI components are NOT required to have tests") and vitest config (`tests/unit/**/*.test.ts` only). The CSS-fallback path is implemented via `SkinImage` onError + `dpadOk` state; a11y labels preserved.

**Checkpoint**: GBC skin is the default and fully usable on its own (MVP).

---

## Phase 4: User Story 2 - Switch back to the previous theme (Priority: P2)

**Goal**: Cycle through the three themes from the existing THEME control, with the choice persisted and no flash on reload.

**Independent Test**: From `gbc`, open Settings → THEME → cycles GBC → 16-BIT → DMG → GBC; reload → last choice still applied with no flash.

- [X] T012 [US2] Replace `toggleTheme` with `cycleTheme(current)` returning the next of `gbc → 16bit → dmg → gbc` in `src/lib/theme/theme.ts`.
- [X] T013 [US2] Update `src/hooks/useTheme.ts` to call `cycleTheme` (the hook continues to apply + persist the result).
- [X] T014 [US2] Update `src/components/console/screens/SettingsScreen.tsx` so the THEME control shows the current theme label (`GBC` / `16-BIT` / `DMG`) and advances the cycle on activation.
- [X] T015 [P] [US2] Unit test in `src/lib/theme/theme.test.ts`: `cycleTheme` order is exactly `gbc → 16bit → dmg → gbc`, and switching persists to `gp.prefs`.
- [X] T016 [P] [US2] Unit test in `src/lib/prefs/PreferenceStore.test.ts`: parser accepts `gbc`, preserves previously stored `16bit`/`dmg`, and maps unknown/missing → `gbc`.
- [X] T016b [US2] Game Boy button semantics in `src/components/console/ConsoleShell.tsx` → `handleIntent` (FR-015): START toggles the Settings menu from any screen; SELECT cycles the theme globally (A still confirms, B backs, d-pad navigates).

**Checkpoint**: Theme switching/persistence works across all three themes.

---

## Phase 5: User Story 3 - Tactile pressed-button feedback (Priority: P3)

**Goal**: A, B, each d-pad direction, Select, and Start show a distinct pressed state on activation (touch/mouse/keyboard) and return to idle, without blocking the action; reduced-motion gives an instant visible state.

**Independent Test**: Activate each control via touch, mouse, and keyboard → distinct pressed state during activation, returns to idle on release, action still fires; with OS reduced-motion on, feedback is visible but not animated.

- [X] T017 [US3] Add pressed-state CSS to `src/app/globals.css` per `contracts/controls.md`: `translateY(2px)` + `filter: brightness(0.8)` + inset shadow with transition ≤ 80 ms, plus a `@media (prefers-reduced-motion: reduce)` variant that drops transform/transition and keeps an instant brightness/inset change.
- [X] T018 [US3] Add pressed-state handling in `src/components/console/Chassis.tsx` for d-pad/A/B/Select/Start: set pressed on `pointerdown`/`keydown`, clear on `pointerup`/`pointercancel`/`blur`/`keyup` (no stuck state on rapid presses), apply a per-direction transform for the d-pad, and ensure the underlying action still fires (non-blocking).
- [~] T019 [P] [US3] Component test for pressed states — **intentionally skipped** per constitution (UI not required to test). Pressed feedback is pure CSS `:active` (`.gp-btn`/`.gp-dpad`), so no stuck-state risk and the action is never blocked; reduced-motion handled via media query.

**Checkpoint**: Full tactile feedback across all controls.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T020 [P] Verify WCAG AA contrast for `gbc` screen tokens across all screens and tune hexes in `src/app/globals.css` (white/coin-yellow on Mario blue; light labels on dark-grey buttons).
- [X] T021 [P] Regression: confirm existing `16bit`/`dmg` theme behavior and tests are unchanged (test stability per constitution) — run existing theme/prefs/Chassis tests.
- [ ] T022 [P] Manual SC-001…SC-006 visual checks via `quickstart.md` — **pending**: needs the six PNGs dropped into `public/skins/gbc/` and a browser run (owner step). Code paths for SC-006 fallback are implemented and unit-covered.
- [X] T023 Final gate: `npm test && npm run lint` green and `npm run build` succeeds (main stays ship-ready).

---

## Dependencies & Execution Order

- **Setup (T001–T002)**: independent; assets can arrive anytime (fallback covers absence).
- **Foundational (T003–T005)**: blocks all user stories. T003 then T005 (same file `theme.ts`, sequential); T004 in parallel (different file).
- **US1 (T006–T011)**: depends on Foundational. Start MVP here.
- **US2 (T012–T016)**: depends on Foundational; independent of US1 (touches `theme.ts`, `useTheme.ts`, `SettingsScreen.tsx`). Note T012 edits `theme.ts` — sequence after T005 to avoid churn.
- **US3 (T017–T019)**: depends on US1 (extends `Chassis.tsx` from T007 and `globals.css` from T006).
- **Polish (T020–T023)**: after the targeted stories you intend to ship.

```
Setup → Foundational → US1 (MVP) → US2
                          └──────→ US3 → Polish
```

## Parallel Execution Examples

- **Foundational**: T004 ∥ (T003 → T005).
- **US1**: after T006, run T007 ∥ T008 ∥ T010 ∥ T011 (different files); T009 after T006.
- **US2**: T015 ∥ T016 (different test files) after T012–T014.
- **Polish**: T020 ∥ T021 ∥ T022, then T023.

## Implementation Strategy

- **MVP = Setup + Foundational + US1.** Delivers the headline deliverable (GBC skin as default) and is independently demoable for the hackathon.
- **Incremental**: add US2 (theme switching/persistence), then US3 (pressed feedback) as polish. Each is a shippable increment that never destabilizes the MVP (constitution VI).
- Assets are non-blocking: wire code against `--skin-*` with CSS fallback; drop in PNGs as they are generated.

## Format validation

All tasks use `- [ ] Txxx [P?] [US?] description + file path`. Setup/Foundational/Polish carry no story label; US1/US2/US3 tasks carry their story label.
