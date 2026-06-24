# Implementation Plan: Background Music

**Branch**: `008-background-music` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/008-background-music/spec.md`

## Summary

Add looping, context-aware background music to the console: a menu track on all
menu screens, a race track during live races and replays, and a final-standings
track once a race/replay finishes and the standings appear. Returning to a menu
resumes the menu track. SETTINGS gains independent MUSIC and SFX mute toggles
(their combination covers music-only, SFX-only, and mute-all). The two largest
tracks (`menu.mp3`, `race.mp3`) are re-encoded under 1MB.

Technical approach: introduce a `MusicEngine` (WebAudio, gapless `loop` buffer
sources through a dedicated music gain bus) parallel to the existing SFX
`SoundEngine`, driven by a `useBackgroundMusic` hook. The current playback
context is derived in `ConsoleShell` from `navState.screen` plus a minimal
race-phase signal lifted out of `LiveRaceScreen`. `StoredPrefs.sound` is extended
with a `musicMuted` flag (existing `muted` continues to govern SFX); volume stays
shared. SFX `SoundEngine` and its tests are left untouched.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Tailwind CSS 3.4, Web Audio API (browser-native); `ffmpeg`/`libmp3lame` as a one-off asset build tool (not a runtime dependency)
**Storage**: `localStorage` via existing `LocalPreferenceStore` (`gp.prefs`); static audio assets under `public/music/`
**Testing**: Vitest (unit) — non-UI logic only (context→track mapping, prefs schema, fake music engine)
**Target Platform**: Installable PWA (Vercel), modern mobile + desktop browsers
**Project Type**: Single web app (Next.js App Router)
**Performance Goals**: Gapless loops; track switch ≤ 1s after context change; no music before user gesture; no main-thread jank on switch
**Constraints**: `menu.mp3` and `race.mp3` each < 1MB shipped; music must not start before audio unlock; missing/failed track never throws or blocks; only one track audible at a time; no page reload to apply mute/context changes
**Scale/Scope**: 3 audio tracks, 3 playback contexts, 1 new SETTINGS row (MUSIC), ~2 new modules (MusicEngine + hook), 1 prefs field, minimal LiveRaceScreen signal lift

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Spec-Driven Development First** — PASS. Spec `008-background-music` exists and precedes code; scope bounded by it. Polish work consistent with roadmap (does not block/destabilize earlier phases).
- **II. Read/Write Separation** (hard gate) — PASS / N/A. Pure client-side audio; no wallet, no JWT, no on-chain or REST writes. Usable in spectator mode with no auth.
- **III. Experience-First, Minimally Functional** — PASS. Strengthens the "feels like a console" identity (SFX + now music) on real screens; not a mockup.
- **IV. Real Gigaverse Data Only** (hard gate) — PASS / N/A. Audio assets only; introduces no fabricated race/pet/leaderboard data. Race-phase signal is read from real race state already on screen.
- **V. Faithful Colorful Retro Art Direction** — PASS. Per-context chiptune-style music reinforces the retro handheld identity (boot/SFX/music as identity, not decoration).
- **VI. Always Ship-Ready** (hard gate) — PASS. Additive and isolated; SFX engine and its tests untouched. Music assets are runtime-cached (not force-precached) so PWA install stays light; build stays green; demo remains end-to-end on real data.
- **Test stability** — PASS. Existing `tests/unit/soundSetting.test.ts` (SFX `FakeSoundEngine`) is unchanged. `LocalPreferenceStore` has no existing test; the `musicMuted` addition is backward-compatible (defaults to `false` when absent). New tests are additive.

No violations → Complexity Tracking left empty.

## Project Structure

### Documentation (this feature)

```text
specs/008-background-music/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (MusicEngine + prefs + SETTINGS UI contract)
│   ├── music-engine.md
│   └── audio-preferences.md
├── checklists/
│   └── requirements.md  # From /speckit.specify
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── lib/
│   ├── sound/
│   │   ├── SoundEngine.ts          # EXISTING — SFX, untouched
│   │   ├── FakeSoundEngine.ts      # EXISTING — untouched
│   │   ├── MusicEngine.ts          # NEW — WebAudio looping music bus
│   │   ├── FakeMusicEngine.ts      # NEW — test double
│   │   └── musicContext.ts         # NEW — pure mapping: (screen, racePhase) → MusicTrackId | null
│   └── prefs/
│       └── PreferenceStore.ts      # MODIFIED — add sound.musicMuted (backward compatible)
├── hooks/
│   ├── useSound.ts                 # EXISTING — untouched
│   └── useBackgroundMusic.ts       # NEW — owns MusicEngine, switches track on context change
└── components/console/
    ├── ConsoleShell.tsx            # MODIFIED — derive music context, wire engine, music mute handler
    └── screens/
        ├── SettingsScreen.tsx      # MODIFIED — split MUTE into MUSIC + SFX toggles
        └── LiveRaceScreen.tsx      # MODIFIED — emit race-phase signal (racing | standings)

public/music/
├── menu.mp3                        # RE-ENCODED < 1MB (~96 kbps)
├── race.mp3                        # RE-ENCODED < 1MB (~96 kbps)
└── final-standings.mp3             # AS-IS (~0.36MB)

tests/unit/
├── musicContext.test.ts            # NEW — context→track mapping
└── musicPrefs.test.ts              # NEW — prefs musicMuted persistence/defaults
```

**Structure Decision**: Single Next.js web app, existing layout. New audio code is
isolated under `src/lib/sound/` (a sibling `MusicEngine`, never modifying
`SoundEngine`) plus one new hook, keeping SFX behavior and its regression test
intact (Principle VI / test stability).

## Complexity Tracking

> No constitution violations — no entries required.
