# Phase 1 Data Model: Animated Race View

The scene introduces **no new persisted or network data**. It derives view-model types from
the existing `RaceAnimState` / `Race` (see `src/lib/racing/types.ts`). Types below are new
**in-memory view models** for rendering and camera state.

## Existing inputs (reused, not redefined)

- `RaceAnimState` — `{ participants: AnimParticipant[]; segments: TrackSegment[];
  trackLengthM: number; tick: number; totalTicks: number; done: boolean }`
- `AnimParticipant` — `{ id; slot; positionM; progress; rank; speedMultiplier; finished; color? }`
- `TrackSegment` — `{ startM; endM; factionId }` (factionId 0–8)
- `Race.raceTemp?: string` — per-race climate (`"hot" | "average" | "cold"` | undefined/null)
- `FACTION_NAMES` / `FACTION_COLORS` — faction id → label/color (ids 1–8; 0 = neutral)

## New view-model types

### Weather
```ts
type Weather = "snow" | "heat" | "clear";
// weatherForTemp("cold") => "snow"; "hot" => "heat"; "average"|null|unknown => "clear"
// "snow" = grey overcast atmosphere + cold winds + drifting snowflakes
```

### SceneRunner (derived per AnimParticipant, per frame)
```ts
interface SceneRunner {
  id: string;
  slot: number;          // stable lane order (from AnimParticipant.slot)
  positionM: number;     // world position along the course
  progress: number;      // 0..1
  rank: number;          // current rank (1 = leader)
  laneIndex: number;     // 0..(fieldSize-1), vertical placement
  color: string;         // AnimParticipant.color ?? FACTION_COLORS[...] ?? default
  name: string;          // from knownNames ?? `#id`
  isLeader: boolean;     // rank === 1
  isYou: boolean;        // id === playerPetId
  isSelected: boolean;   // id === camera.selectedPetId
  boosted: boolean;      // speedMultiplier > 1 (faction segment / item)
  finished: boolean;
}
```
**Validation/derivation rules**
- `laneIndex` is assigned from `slot` order, distributed across the track band by `fieldSize`
  (2–8). `color` falls back to faction color, then a neutral default (FR; edge: missing color).
- `boosted` is read from `speedMultiplier`, never recomputed (FR-007a, FR-015).

### CameraState (owned by `useRaceCamera`)
```ts
interface CameraState {
  selectedPetId: string | null;  // null => auto-follow leader
  mode: "follow-leader" | "manual";
  focusPositionM: number;        // world position the camera centers on
}
// nav("up")   => select runner immediately AHEAD (greater positionM), mode = "manual"
// nav("down") => select runner immediately BEHIND (lesser positionM), mode = "manual"
// boundaries clamp (no wrap by default)
```
**State transitions**
- Initial: `mode="follow-leader"`, `selectedPetId=null`, focus = leader position.
- On `nav(dir)`: compute adjacent runner by `positionM` (ties → rank → slot); set
  `selectedPetId`, `mode="manual"`. At the field boundary, selection is unchanged (clamp).
- Selected runner finishes: hold focus on it; when the whole race is `done`, may revert to leader.
- New race / `raceId` change: reset to initial.

### SegmentTheme (derived for the focused position)
```ts
interface SegmentTheme {
  factionId: number;     // 0..8, from factionAtPositionM(segments, focusPositionM)
  label: string;         // FACTION_NAMES[factionId] ?? "Neutral"
  // asset keys for far/mid/near layers resolved by ParallaxBackground
}
```

### SceneViewModel (assembled by `RaceScene`, passed to children)
```ts
interface SceneViewModel {
  runners: SceneRunner[];     // sorted by laneIndex for render; by positionM for camera
  fieldSize: number;          // runners.length (2..8)
  trackLengthM: number;
  weather: Weather;           // weatherForTemp(race.raceTemp)
  camera: CameraState;
  focusTheme: SegmentTheme;   // faction theme at camera.focusPositionM
  phase: "waiting" | "running" | "finished";
  isReplay: boolean;
}
```

## Relationships

```
Race.raceTemp ──► Weather (snow|heat|clear) ──► WeatherOverlay (canvas)
RaceAnimState.segments + camera.focusPositionM ──► SegmentTheme ──► ParallaxBackground
RaceAnimState.participants ──► SceneRunner[] ──► RunnerSprite (×N) + RaceHud
useRaceCamera(runners, intent) ──► CameraState ──► world translate (all layers)
```

## Notes
- `phase`: `waiting` when `totalTicks === 0` (pre-race grid), `finished` when `animState.done`,
  else `running`. Mirrors existing `RaceTrack` logic.
- No data is written; the model is recomputed each render/tick from existing state.
