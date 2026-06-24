# Contract: Scene Component Tree (UI)

Presentational components under `src/components/console/race/scene/`. All are `"use client"`,
pure functions of props (no data fetching), themed with existing CSS tokens
(`--color-screen`, `--color-ink`, `--color-highlight`, etc.).

## `<RaceScene>` — orchestrator (swap-in for RaceTrack's animated branch)
```ts
interface RaceSceneProps {
  animState: RaceAnimState;          // existing
  raceTemp?: string | null;          // Race.raceTemp
  knownNames?: Map<string, string>;  // id → display name
  playerPetId?: string | null;
  isReplay?: boolean;
  navRef?: MutableRefObject<((dir: "Up" | "Down") => void) | null>; // D-pad hook-in
}
```
- Builds `SceneViewModel` (see data-model), owns `useRaceCamera`, lays out child layers
  back-to-front: `ParallaxBackground` → track ground → `RunnerSprite[]` → `WeatherOverlay`
  → `RaceHud`.
- Registers `navRef.current = camera.nav` so the screen/shell can drive Up/Down.
- Phase handling: `waiting` shows a starting-grid state; `finished` keeps the final frame
  (final standings rendering stays in `LiveRaceScreen`).
- MUST handle 2–8 runners (count-driven vertical layout) and `prefers-reduced-motion`.

## `<ParallaxBackground>`
```ts
interface ParallaxBackgroundProps {
  factionId: number;        // 0..8 at camera focus
  cameraOffsetPx: number;   // world translate for parallax math
  reducedMotion: boolean;
}
```
- Renders far/mid/near layers for the faction; cross-fades on `factionId` change.
- Layer translate = `cameraOffsetPx * layerFactor` (far slowest). `id 0` → neutral set.
- Missing asset → code-drawn placeholder (build stays shippable).

## `<WeatherOverlay>`
```ts
interface WeatherOverlayProps {
  weather: Weather;         // "snow" | "heat" | "clear"
  reducedMotion: boolean;   // when true: static tint, no particles
}
```
- Single `<canvas>` particle system (ported from `prototypes/effects-demo.html`):
  snow + grey overcast tint + cold-wind gusts (cold), heat-haze + flame flecks (hot), nothing
  for clear. Pauses when offscreen/done.

## `<RunnerSprite>`
```ts
interface RunnerSpriteProps {
  runner: SceneRunner;
  xPx: number; yPx: number; // resolved screen position
  scale: number;            // field-size-driven
  reducedMotion: boolean;
}
```
- Sprite-sheet gallop via CSS `steps()`; boost aura + speed lines when `runner.boosted`.
- Leader highlight; `isYou` marker (`▶`/glow); rank label above sprite (hidden pre-race).
- Faction color tint with fallback to `FACTION_COLORS` / default.

## `<RaceHud>`
```ts
interface RaceHudProps {
  runners: SceneRunner[];   // for compact standings / leader
  you?: SceneRunner | null;
  showYouOffscreenMarker: boolean; // when your runner is off-camera
  isReplay: boolean;
}
```
- Compact, always-readable overlay: leader, your-Gigling standing, replay label.
- Off-screen edge marker pointing toward your runner when not in view (FR-005).

## Acceptance hooks (map to spec)
- FR-001/001a: animated sprites + parallax, SMB style → `RunnerSprite` + `ParallaxBackground`.
- FR-003/016: camera follow + steer → `RaceScene` + `useRaceCamera` + `navRef`.
- FR-004/005: leader/you readability → `RunnerSprite` + `RaceHud`.
- FR-006: faction scenery → `ParallaxBackground`.
- FR-007: weather → `WeatherOverlay`.
- FR-011: 2–8 layout → `RaceScene` layout math.
- FR-012/014: reduced motion / degrade → `reducedMotion` prop threaded to all layers.
