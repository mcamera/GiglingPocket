# Contract: D-pad ↔ Camera Wiring

Reuses the existing **ref-callback** pattern already used for `join-race`
(`joinRaceNavRef` in `ConsoleShell.tsx`). No new global input system.

## Flow
```
Physical/keyboard D-pad
  → ConsoleShell.handleIntent(intent)
    → if screen === "live-race" && (intent === "Up" || intent === "Down"):
         liveRaceNavRef.current?.(intent)   // consume; do NOT fall through to navReducer
  → LiveRaceScreen registers liveRaceNavRef from RaceScene's navRef
    → RaceScene sets navRef.current = camera.nav
      → useRaceCamera.nav("up"|"down") updates selectedPetId (see scene-logic camera.ts)
```

## ConsoleShell changes
- Add `const liveRaceNavRef = useRef<((intent: "Up" | "Down") => void) | null>(null);`
- In `handleIntent`, before the generic `dispatch(intent)`:
  ```ts
  if (screen === "live-race" && (intent === "Up" || intent === "Down")) {
    play("navigate");
    liveRaceNavRef.current?.(intent);
    return;
  }
  ```
- Pass `liveRaceNavRef` into `<LiveRaceScreen ... />` (both live and replay render paths).
- `B`/Back behavior on live-race is unchanged.

## LiveRaceScreen changes
- Accept `liveRaceNavRef` prop; pass it through to `RaceTrack`/`RaceScene` as `navRef`.
- Pass `raceTemp={race?.raceTemp}` and `playerPetId` down so the scene can compute weather and
  mark the player's runner.
- Footer hint "↑↓ MOVE" already present — now functional (selects ahead/behind).

## Behavior (maps to FR-016 / US4 / SC-008)
- `Up` → select runner immediately ahead; camera scrolls forward to center it.
- `Down` → select runner immediately behind; camera scrolls back to center it.
- Boundary: at front-most/back-most, selection stays put (clamp; no wrap by default).
- Re-center animates in < 1s (SC-008). Reduced-motion: snap instead of animate.
- Before the race starts (pre-race grid) selection is a no-op or selects by slot; after `done`,
  selection still allows panning the final frame.

## Notes
- Selection state lives in `useRaceCamera` (inside the scene), not in `navReducer`, so leaving
  and re-entering the screen resets it (acceptable; matches join-race pattern).
