# Phase 0 Research: Animated Race View

All decisions favor the 2-day window, the small PWA screen, and the constitution
(real data, colorful retro, always ship-ready). No NEEDS CLARIFICATION remained from the
spec; the items below resolve the technical "how".

## R1. Rendering technique: DOM/CSS sprites vs `<canvas>` vs Three.js

- **Decision**: 2D **DOM/CSS** for runners + parallax (CSS `transform: translate3d`, sprite
  sheets animated with `steps()`), plus a **single `<canvas>`** for weather particles.
- **Rationale**: Confirmed in the spec clarification (2D + parallax). DOM/CSS keeps the
  pixel-art identity, is GPU-composited, trivially themeable with existing CSS tokens, and was
  already validated in `prototypes/effects-demo.html`. A lone canvas isolates the only
  particle-heavy part. Avoids a new dependency and Three.js' size/perf/legibility costs.
- **Alternatives considered**: Three.js/WebGL (rejected: heaviest, clashes with pixel look,
  highest deadline risk); full-canvas scene (rejected: loses easy CSS theming/markup a11y for
  HUD and reuses less of the existing component idioms).

## R2. Position → screen mapping & camera

- **Decision**: World space = meters along the course (`positionM`, `trackLengthM`). The scene
  renders a wide world strip; a **camera offset** translates the world layers so the focused
  runner sits at a fixed screen anchor (~45% from left). Default focus = leader; viewer can
  select any runner. Parallax layers translate by `cameraOffset * layerFactor`.
- **Rationale**: `useLiveRace` already produces per-runner `positionM`/`progress` per tick;
  mapping meters→px with one scale factor keeps every layer and runner consistent and makes the
  camera a single derived number. Time-alignment is inherited from the existing tick loop
  (FR-002) — the scene is a pure function of `animState`.
- **Alternatives**: per-runner independent scroll (rejected: breaks shared parallax and makes
  "ahead/behind" incoherent).

## R3. Camera selection from D-pad (FR-016 / US4)

- **Decision**: Maintain `selectedPetId` in `useRaceCamera`. Up = next runner with **greater**
  `positionM`; Down = next with **lesser**. Ties broken by `rank` then `slot`. Default
  selection follows the current leader until the viewer presses a direction ("manual" mode);
  manual selection persists. **Boundary rule**: clamp (stay on front/back-most; no wrap) —
  simplest and avoids disorienting jumps (edge case in spec). If the selected runner finishes,
  hold focus on it through the finish, then fall back to leader.
- **Rationale**: Matches FR-016/SC-008 and the spec edge cases. Reuses the existing
  `joinRaceNavRef` ref-callback pattern so `ConsoleShell` routes Up/Down to the screen without a
  new global input system.
- **Alternatives**: wrap-around (rejected by default; documented as the single alternative rule
  in the spec edge case); rank-based ordering (rejected: spec says "by track position").

## R4. Faction landscape per segment (FR-006)

- **Decision**: `factionAtPositionM(segments, m)` returns the `factionId` (0–8) of the segment
  containing the camera-focused runner's position; `ParallaxBackground` cross-fades its
  far/mid/near layers to that faction's asset set on change. `id 0` → neutral theme.
- **Rationale**: Segments already exist on `RaceAnimState.segments` with `startM/endM/factionId`.
  Re-theming off the focused runner keeps background and foreground in sync with what the viewer
  is watching.
- **Alternatives**: theme by leader always (rejected: desyncs from a manually selected runner).

## R5. Weather from `raceTemp` (FR-007)

- **Decision**: `weatherForTemp(raceTemp)` → `"snow" | "heat" | "clear"`. `cold`→snow (grey
  overcast tint + cold-wind gusts + drifting snowflakes), `hot`→heat haze + flame flecks,
  `average`→clear; `null`/unknown/pre-race → clear. Implemented as the canvas particle system
  from the prototype, tinted via theme tokens.
- **Rationale**: `raceTemp` is per-race (verified in recordings and already mapped in
  `toRace`). Prototype already proves the three states look good and perform.
- **Alternatives**: per-segment climate (rejected: not in the data — climate is per-race).

## R6. Sprite animation & assets

- **Decision**: One base Gigling **run-cycle sprite sheet** (2–4 frames) animated with CSS
  `steps()`; faction/runner color via palette-tinted variants or CSS filter where acceptable;
  a **boost** pose/aura state. Backgrounds are seamless tileable PNG layers per faction. Assets
  generated per `assets-prompts.md`. **Incremental fallback**: until art lands, use the
  code-drawn placeholder sprite/landscape from the prototype so the build stays shippable
  (Constitution VI). Faction color falls back to `FACTION_COLORS`.
- **Rationale**: Sprite sheets + `steps()` is the canonical retro technique; placeholders keep
  `main` deployable while art is produced in parallel (2-day risk control).
- **Alternatives**: runtime-generated sprites (rejected: needless complexity); per-frame PNGs
  (acceptable but sheets are fewer requests).

## R7. Variable field size 2–8 (FR-011)

- **Decision**: Lanes are vertically distributed across the track band based on the **actual**
  runner count; vertical spacing and sprite scale interpolate between the 2-runner and 8-runner
  extremes so a small field fills the band and a full field stays legible. The player's own
  Gigling always keeps a marker (HUD) even when off-camera.
- **Rationale**: Field size varies per race (confirmed: `config.numPets`, 2–8). A count-driven
  layout avoids both sparse and cramped extremes (spec edge case).
- **Alternatives**: fixed 8-lane grid (rejected: looks empty/sparse for small fields).

## R8. Reduced motion & low-end degradation (FR-012, FR-014)

- **Decision**: On `prefers-reduced-motion`, disable gallop animation, parallax scroll, and
  weather particles; convey progress by **snapping** runner positions per tick and showing a
  static weather tint. Low-end heuristic (or a perf cap) reduces particle counts and parallax
  layers. Reuse the project's existing `motion-safe:` Tailwind convention.
- **Rationale**: Matches FR-012/FR-014 and existing patterns in `RaceTrack`/screens.
- **Alternatives**: ignore reduced motion (rejected: accessibility + constitution polish).

## R9. Integration / swap point

- **Decision**: Keep `RaceTrack` as the entry; its **animated branch** delegates to
  `<RaceScene animState raceTemp playerPetId knownNames isReplay />`. The static/open fallback
  branch is untouched. `LiveRaceScreen` passes `race.raceTemp` and registers a
  `liveRaceNavRef`; `ConsoleShell` routes Up/Down on the `live-race` screen to it.
- **Rationale**: Minimal blast radius, preserves the proven data flow, satisfies "replace the
  lane view" (FR-001) without touching the data layer (FR-015).
- **Alternatives**: new screen alongside live-race (rejected: spec says replace, and it would
  duplicate wiring).

## R10. Testing strategy

- **Decision**: Unit-test the pure helpers (`camera.ts`, `factionZone.ts`, `weather.ts`) with
  `npm test`. Visual/behavioral verification through `/dev/replay` against the 20 recorded
  sessions (covering `cold`/`average`/`hot` and 2–8 fields), then one live race.
- **Rationale**: Constitution scopes tests to critical non-UI logic; recordings give
  deterministic coverage (FR-017) before spending a live race.
- **Alternatives**: snapshot/DOM tests for UI (rejected: out of scope per constitution, low ROI
  for a 2-day visual feature).
