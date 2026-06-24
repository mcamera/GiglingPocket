# Quickstart: Animated Race View

How to build, run, and verify the feature. Read `plan.md`, `data-model.md`, and `contracts/`
first.

## Prerequisites
- Node ≥ 20, repo deps installed (`npm install`).
- On branch `007-animated-race-view`.
- No new dependencies are required (no Three.js).

## Where things go
- Presentational scene: `src/components/console/race/scene/*` (see `contracts/scene-components.md`).
- Pure logic (unit-tested): `src/lib/racing/scene/*` (see `contracts/scene-logic.md`).
- Camera hook: `src/hooks/useRaceCamera.ts`.
- Wiring: `RaceTrack.tsx` (delegate animated branch), `LiveRaceScreen.tsx`, `ConsoleShell.tsx`
  (see `contracts/dpad-camera.md`).
- Assets: `public/skins/scene/*` (see `contracts/assets-manifest.md`); placeholders until art lands.

## Build order (matches user-story priority)
1. **Pure logic + tests**: `weather.ts`, `factionZone.ts`, `camera.ts`, `layout.ts` → `npm test`.
2. **P1 — RaceScene MVP**: `RaceScene` + `RunnerSprite` + `ParallaxBackground` (placeholders) +
   track ground, camera auto-follows leader. Delegate `RaceTrack`'s animated branch to it.
3. **P2 — readability + D-pad**: `RaceHud` (leader/you/off-screen marker) and `useRaceCamera`
   + `liveRaceNavRef` wiring (Up/Down steer).
4. **P3 — climate + faction**: `WeatherOverlay` (port prototype), faction backgrounds, boost FX.
5. **Polish**: reduced-motion + low-end degradation, 2–8 layout tuning, real art swap-in.

## Run & verify (deterministic, no live race spent)
1. `npm run dev`
2. Open **`/dev/replay`** (dev only) and pick a recorded session.
   - The replay drives the real `LiveRaceScreen` via `PlaybackRacingApiClient` /
     `PlaybackRaceSocket` — so the new scene renders exactly as in production.
3. Verify against acceptance scenarios:
   - **US1/FR-002/003**: sprites run; positions track real progress; camera follows leaders.
   - **US4/FR-016/SC-008**: press ↑/↓ → selection moves to runner ahead/behind, camera
     re-centers < 1s; clamps at field ends.
   - **US2/FR-004/005**: leader distinguished; your runner marked + off-screen marker.
   - **US3/FR-006/007/007a**: faction scenery changes per segment; weather matches `raceTemp`
     (cold = grey overcast + cold wind + snow, hot = flames, average = clear); boost shows while
     in faction segment.
   - **FR-011**: try 2-runner and 8-runner recordings — neither sparse nor cramped.
   - **FR-012**: enable OS "reduce motion" → no gallop/parallax/particles; positions snap.
4. Visual-only weather check: open `prototypes/effects-demo.html` to compare the canvas effects.
5. Final: watch **one live race** to confirm parity with replay.

## Selecting recordings by climate
Find a recorded session's climate quickly:
```
grep -rl 'raceTemp.\{0,4\}cold' recordings/      # cold (snow + cold wind)
grep -rl 'raceTemp.\{0,4\}hot' recordings/        # hot  (heat+flames)
grep -rl 'raceTemp.\{0,4\}average' recordings/     # average (clear)
```

## Done criteria
- `npm test` green (scene logic) and `npm run lint` clean.
- All acceptance scenarios pass in `/dev/replay` and on one live race.
- `main` stays buildable/deployable; PR `feat(007): animated race view` opened (final task).
