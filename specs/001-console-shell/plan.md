# Implementation Plan: Console Shell

**Branch**: `001-console-shell` | **Date**: 2026-06-16 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-console-shell/spec.md`

## Summary

Build the GiglingPocket "console shell" (Phase P1): a fictional 16-bit color handheld
that boots, frames a screen viewport in a chassis with a D-pad and A/B/Start/Select,
and is fully navigable by keyboard or on-screen controls with per-interaction SFX. It
includes a home menu with coming-soon placeholders, an instant 16-bit↔DMG theme
switch, persistent sound controls, and an installable, offline-navigable PWA. No
racing data, wallet, or onchain — those are later phases.

Technical approach (from research.md): Next.js App Router + TypeScript + Tailwind;
Serwist for the PWA service worker; a dependency-free Web Audio `SoundEngine`, a
`localStorage` `PreferenceStore`, and a pure `navReducer` — each a thin, mockable
boundary — driving one input-intent stream shared by keyboard and on-screen buttons.
Themes are CSS custom properties toggled via a `data-theme` attribute on `<html>`.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20)
**Primary Dependencies**: Next.js (App Router) + React, Tailwind CSS, `@serwist/next`
(PWA). Self-hosted pixel font via `next/font/local`. No runtime audio/state libs.
**Storage**: Browser `localStorage` (theme + sound prefs only); no backend, no DB.
**Testing**: Vitest, single command `npm test`, non-UI logic only (reducer, sound
setting/gain, preference store with named fakes).
**Target Platform**: Evergreen desktop + mobile browsers; installable PWA on Vercel.
**Project Type**: Web application (single Next.js app, frontend-only this phase).
**Performance Goals**: Time-to-home < 5s (SC-001); theme recolor < 1s, no reload
(SC-004); smooth (~60fps) boot/nav animation; zero console errors (SC-009).
**Constraints**: Offline-navigable app shell after first load (SC-007); usable
320–1920px (SC-008); graceful audio-autoplay handling (FR-013); honor reduced-motion
(FR-014); `main` always deployable (Principle VI).
**Scale/Scope**: 4 screens (boot, home, settings, coming-soon); 3 home entries; 5
SFX; 2 themes. Solo builder, ~10-day sprint (this is one slice of P1).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
| --- | --- | --- |
| I. Spec-Driven Development First | ✅ PASS | Plan derives from spec.md; this is P1 in the roadmap; no scope expansion. |
| II. Read/Write Separation | ✅ PASS (N/A writes) | No wallet/JWT/onchain here. The "boundary" discipline is honored: SoundEngine, PreferenceStore are thin, injected interfaces. Spectator/player work is out of scope. |
| III. Experience-First, Minimally Functional | ✅ PASS | Whole feature is the experience; it is genuinely functional (real nav, sound, install, offline), not a mockup. |
| IV. Real Gigaverse Data Only | ✅ PASS (N/A) | No race/pet data in this phase; placeholders only. No mocked race data anywhere. |
| V. Faithful 16-bit Art Direction | ✅ PASS | Default `data-theme="16bit"`; DMG is opt-in only (FR-008, D5). |
| VI. Always Ship-Ready | ✅ PASS | PWA deployable to Vercel each commit; slice is demoable end-to-end (quickstart). |
| Tech & Platform Constraints | ✅ PASS | Next.js+React+Tailwind, viem/Pusher not needed this phase, English-only artifacts. |
| Development Standards | ✅ PASS | Single-command Vitest on non-UI logic; named fakes; explicit types, no `any`; boundaries wrapped + injected; Prettier/ESLint default. |

**Result**: PASS. No violations → Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-console-shell/
├── plan.md              # This file
├── research.md          # Phase 0: 8 decisions (PWA, sound, nav, persistence, theme, boot, responsive, tests)
├── data-model.md        # Phase 1: client state entities
├── quickstart.md        # Phase 1: run/test/demo checklist
├── contracts/
│   └── internal-interfaces.md   # SoundEngine, PreferenceStore, navReducer, ConsoleInput
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
public/
├── manifest.webmanifest
├── icons/                      # PWA icons (192/512, maskable)
├── fonts/                      # self-hosted pixel font
└── sfx/                        # boot/navigate/confirm/back/error assets

src/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # <html data-theme> root, pre-hydration theme script, providers
│   ├── page.tsx                # mounts the ConsoleShell (boot → home)
│   ├── globals.css             # CSS custom properties per theme, Tailwind layers
│   └── sw.ts                   # Serwist service worker entry
├── components/
│   └── console/                # UI only (no tests required)
│       ├── ConsoleShell.tsx    # chassis + screen viewport + button cluster
│       ├── Chassis.tsx         # device frame, D-pad, A/B/Start/Select
│       ├── BootSequence.tsx    # splash + boot SFX + reduced-motion branch
│       ├── screens/
│       │   ├── HomeScreen.tsx
│       │   ├── SettingsScreen.tsx   # theme toggle + sound controls
│       │   └── ComingSoonScreen.tsx
│       └── FocusCursor.tsx     # always-visible focus indicator
├── lib/                        # boundaries + pure logic (unit-tested)
│   ├── sound/
│   │   ├── SoundEngine.ts      # Web Audio impl of the contract
│   │   └── FakeSoundEngine.ts  # test double
│   ├── prefs/
│   │   ├── PreferenceStore.ts  # localStorage impl + defaults/clamping
│   │   └── FakePreferenceStore.ts
│   ├── nav/
│   │   ├── navReducer.ts       # pure reducer
│   │   └── intents.ts          # InputIntent / ScreenId types
│   ├── theme/
│   │   └── theme.ts            # theme tokens + apply/persist helpers
│   └── config/
│       └── menu.ts             # static MenuEntry list
├── hooks/
│   ├── useConsoleInput.ts      # keyboard + button → InputIntent (+ audio unlock)
│   ├── useSound.ts             # binds SoundEngine to SoundSetting
│   └── useTheme.ts             # binds data-theme to PreferenceStore

tests/
└── unit/
    ├── navReducer.test.ts
    ├── soundSetting.test.ts
    └── preferenceStore.test.ts
```

**Structure Decision**: Single Next.js App Router web app. The constitution's
boundary rule is realized by the `src/lib/**` interfaces (sound, prefs, nav, theme)
which are injected into React via `src/hooks/**` and consumed by pure-UI components in
`src/components/console/**`. Tests target only `src/lib` logic. This same `lib/hooks`
seam is where the later phases' Gigaverse REST/Pusher/wallet boundaries (P2/P3) will
plug in without touching the shell — keeping read/write separation structurally ready.

## Complexity Tracking

> No constitution violations — section intentionally empty.
