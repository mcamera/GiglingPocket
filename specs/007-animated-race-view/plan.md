# Implementation Plan: Animated Race View

**Branch**: `007-animated-race-view` | **Date**: 2026-06-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/007-animated-race-view/spec.md`

## Summary

Replace the line-and-dot `RaceTrack` view with a **Super Mario Bros.-style 2D side-scrolling
race scene**: animated Gigling sprites running over a multi-layer parallax track, a camera
that follows the action (and that the viewer can steer with the D-pad Up/Down between
runners), per-segment faction landscapes, per-race weather overlays (snow+cold-wind /
heat+flames / clear from `raceTemp`), and visible boosts. The scene is driven entirely by the existing
`RaceAnimState` (progress, rank, speedMultiplier, finished, segments, trackLengthM) plus
`Race.raceTemp` — **no new backend, no new runtime deps**. It is developed and verified
against the existing recorded races (`/dev/replay`) before live validation.

Technical approach: a new presentational subtree under `src/components/console/race/scene/`
swapped in where `RaceTrack` currently renders the animated branch. Pure, testable helpers
(camera selection, faction-at-position, weather mapping) live under `src/lib/racing/scene/`.
Sprites/parallax use CSS transforms + sprite sheets; weather uses a single `<canvas>` ported
from the validated prototype (`prototypes/effects-demo.html`). D-pad steering reuses the
existing `joinRaceNavRef` ref-callback pattern.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Tailwind CSS 3.4; existing
`@serwist/next` PWA shell. **No new runtime dependency** (no Three.js); rendering via DOM/CSS
transforms + one `<canvas>` for weather particles.
**Storage**: `localStorage` via existing `PreferenceStore` (reduced-motion / theme only). Static
pixel-art assets under `public/skins/scene/`. No DB/backend.
**Testing**: existing unit runner (`npm test`) for pure scene logic; manual/visual via `/dev/replay`.
**Target Platform**: Installable PWA (mobile-first), small console screen primary viewport.
**Project Type**: Web (single Next.js project).
**Performance Goals**: smooth playback (~60fps target, no perceptible stutter) for a full
8-runner field on a mid-range mobile (SC-003); D-pad re-center < 1s (SC-008).
**Constraints**: respect `prefers-reduced-motion`; graceful degradation on low-end devices
(reduce particles / parallax depth); coherent across themes; read-only (no writes).
**Scale/Scope**: 2–8 runners per race; one race scene on screen at a time; ~5 new components +
~3 pure helper modules + asset set (8 faction backdrops + neutral, sprite sheet, weather accents).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven Development First | ✅ PASS | Spec + clarifications complete; this plan precedes code. Fits roadmap polish of the spectator/player race view. |
| II. Read/Write Separation | ✅ PASS (hard gate) | Purely read-only presentation; no wallet, no writes, no new endpoints. |
| III. Experience-First, Minimally Functional | ✅ PASS | High-polish visual, but driven by **real** race data; degrades gracefully rather than faking. |
| IV. Real Gigaverse Data Only | ✅ PASS (hard gate) | Scene consumes real `RaceAnimState`/`raceTemp` from live + recorded real races. Static art assets are presentation, not fabricated race data. No mocks outside tests. |
| V. Faithful Colorful Retro Art Direction | ✅ PASS | SMB-style colorful pixel art; never monochrome-default; coherent with GBC skin. |
| VI. Always Ship-Ready | ✅ PASS (hard gate) | Built on a feature branch; replaces only the animated render branch; missing assets fall back to code-drawn placeholders so `main` stays buildable/deployable. PR-to-main is the final step. |

**Result**: No violations. Complexity Tracking not required.

Development-standards notes: pure scene logic (camera selection, faction-at-position, weather
mapping) gets unit tests (critical non-UI logic); UI components are not required to have tests.
Files kept < 500 lines, functions small, explicit types, no `any`. External I/O unchanged
(reuses existing REST/socket/playback clients). All artifacts in English.

## Project Structure

### Documentation (this feature)

```text
specs/007-animated-race-view/
├── plan.md              # This file
├── spec.md              # Feature spec (done)
├── research.md          # Phase 0 output (this command)
├── data-model.md        # Phase 1 output (this command)
├── quickstart.md        # Phase 1 output (this command)
├── contracts/           # Phase 1 output (this command)
│   ├── scene-components.md   # Props/contract for the scene component tree
│   ├── scene-logic.md        # Pure helper signatures + rules (unit-tested)
│   ├── dpad-camera.md        # D-pad Up/Down ↔ camera selection wiring
│   └── assets-manifest.md    # Sprite/parallax/weather asset list (+ prompts ref)
├── assets-prompts.md    # Image-gen prompts (already created)
├── prototypes/
│   └── effects-demo.html # Validated weather/parallax prototype (already created)
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── components/console/race/
│   ├── RaceTrack.tsx                 # MODIFIED: animated branch delegates to RaceScene
│   │                                 #   (static/open fallback branch kept)
│   └── scene/                        # NEW — presentational scene subtree
│       ├── RaceScene.tsx             # orchestrator: composes layers, owns camera hook
│       ├── ParallaxBackground.tsx    # far/mid/near faction layers, segment-driven
│       ├── WeatherOverlay.tsx        # canvas snow+cold-wind/heat+flames/clear from raceTemp
│       ├── RunnerSprite.tsx          # animated gigling sprite + boost/leader/you/rank
│       └── RaceHud.tsx               # leader/standings + your-gigling off-screen marker
├── hooks/
│   └── useRaceCamera.ts             # NEW — selected runner + follow rule + nav(dir)
├── lib/racing/scene/                # NEW — pure, unit-tested logic
│   ├── camera.ts                    # selectAdjacentRunner, cameraFocusPosition
│   ├── factionZone.ts               # factionAtPositionM(segments, m)
│   └── weather.ts                   # weatherForTemp(raceTemp)
├── components/console/screens/
│   └── LiveRaceScreen.tsx           # MODIFIED: register liveRaceNavRef, pass raceTemp/selection
└── components/console/
    └── ConsoleShell.tsx             # MODIFIED: route Up/Down to liveRaceNavRef on live-race

public/skins/scene/                  # NEW static assets (see contracts/assets-manifest.md)

tests/ (or src/**/*.test.ts per existing convention)
└── scene logic unit tests          # camera.ts, factionZone.ts, weather.ts
```

**Structure Decision**: Single Next.js project (web). Presentation lives in
`src/components/console/race/scene/`; pure logic in `src/lib/racing/scene/` so it is unit-
testable without the DOM. The swap point is `RaceTrack`'s existing animated branch, keeping
the static/open fallback intact and preserving the current data flow
(`useLiveRace` → `RaceAnimState` → render).

## Complexity Tracking

> No Constitution violations — section intentionally empty.
