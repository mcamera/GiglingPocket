# Phase 1 Data Model: Background Music

The feature is client-only; "entities" are in-memory types and one persisted
preferences shape. No backend, no DB.

## 1. MusicTrackId / MusicContext

```ts
// src/lib/sound/musicContext.ts
export type MusicTrackId = "menu" | "race" | "final-standings";

/** Coarse race-screen phase, lifted from LiveRaceScreen. */
export type RacePhase = "racing" | "standings";
```

- **Track files** (1:1 with `MusicTrackId`):
  - `menu` → `/music/menu.mp3`
  - `race` → `/music/race.mp3`
  - `final-standings` → `/music/final-standings.mp3`
- **Invariant**: at most one track active at a time (FR-006).
- **Invariant**: every track loops while active (FR-005).

### Context mapping (pure)

`musicContextFor(screen, racePhase) → MusicTrackId | null`

| screen | racePhase | result |
|--------|-----------|--------|
| `live-race` | `racing` | `race` |
| `live-race` | `standings` | `final-standings` |
| any other (`home`, `settings`, `spectator-menu`, `race-list`, `replay-list`, `roster`, `gigling-detail`, `leaderboard`, `player-menu`, `my-giglings`, `join-race`, `claims`) | — | `menu` |
| `boot` / pre-unlock | — | `null` (silent) |

- Live races and replays both use the `live-race` screen → both resolve to `race`
  while playing, then `final-standings` once standings show.
- Leaving any race back to a menu screen → `menu` (FR-004).

## 2. Audio Preferences (persisted) — extension of StoredPrefs

**Current shape** (`src/lib/prefs/PreferenceStore.ts`):
```ts
interface StoredPrefs {
  theme: "gbc" | "16bit" | "dmg";
  sound: { muted: boolean; volume: number };
}
```

**New shape**:
```ts
interface StoredPrefs {
  theme: "gbc" | "16bit" | "dmg";
  sound: {
    muted: boolean;       // SFX mute (UNCHANGED meaning — governs SoundEngine)
    musicMuted: boolean;  // NEW — music mute (governs MusicEngine), default false
    volume: number;       // shared master volume for both buses (UNCHANGED)
  };
}
```

- **Field**: `sound.musicMuted: boolean`, default `false`.
- **Backward compatibility**: `parsePrefs` must default `musicMuted` to `false`
  when absent or non-boolean (old `gp.prefs` blobs have no `musicMuted`). No
  migration needed; readers tolerate the missing field.
- **`muted` semantics unchanged**: still the SFX flag, preserving existing behavior
  and `tests/unit/soundSetting.test.ts`.
- **Validation**: `musicMuted` coerced like `muted` (boolean-or-default). `volume`
  clamp unchanged.

### State derivation for the two buses

| `sound.muted` (SFX) | `sound.musicMuted` | SFX bus | Music bus | User-visible state |
|---------------------|--------------------|---------|-----------|--------------------|
| false | false | on | on | everything plays |
| false | true | on | muted | music only muted |
| true | false | muted | on | SFX only muted |
| true | true | muted | muted | mute all |

SFX gain = `muted ? 0 : volume`; Music gain = `musicMuted ? 0 : volume`.

## 3. MusicEngine playback state (in-memory, not persisted)

```ts
interface MusicEngineState {
  isUnlocked: boolean;        // becomes true after user gesture
  current: MusicTrackId | null; // currently-playing track (null = silent)
  desired: MusicTrackId | null; // requested track; applied once unlocked+loaded
  musicMuted: boolean;
  volume: number;             // 0..1, shared master
}
```

- **Transitions**:
  - `unlock()`: silent → unlocked; if `desired` set, start it.
  - `setTrack(id | null)`: set `desired`; if unlocked, stop `current` and start `id`
    (no-op if `id === current`, so intra-context navigation never restarts — FR/US1 #5).
  - `setGain(musicMuted, volume)`: update music bus gain; does not change `current`
    (muting keeps the track "playing silently" so unmute is instant — FR-012).
- **Failure**: a missing/failed track buffer leaves the bus silent for that id and
  never throws (FR-007).
