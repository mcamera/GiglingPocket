# Contract: MusicEngine

A client-side interface for looping background music, parallel to the existing
`SoundEngine` (SFX). Lives at `src/lib/sound/MusicEngine.ts`. A `FakeMusicEngine`
test double mirrors it for unit tests. The SFX `SoundEngine` is **not** modified.

```ts
// src/lib/sound/MusicEngine.ts
import type { MusicTrackId } from "./musicContext";

export interface MusicEngine {
  /** Resume/create the AudioContext. MUST be called from a user-gesture handler. */
  unlock(): Promise<void>;

  /** True once unlocked; before this, setTrack() only records intent (silent). */
  readonly isUnlocked: boolean;

  /** Currently audible track, or null when silent. */
  readonly current: MusicTrackId | null;

  /**
   * Request the track for the current context (or null to stop).
   * - No-op if id === current (intra-context navigation never restarts the loop).
   * - Before unlock: remembered and applied on unlock().
   * - Loops continuously (gapless) until replaced.
   * - Missing/failed track buffer = silent for that id; never throws.
   */
  setTrack(id: MusicTrackId | null): void;

  /** Music bus gain = musicMuted ? 0 : clamp(volume,0,1). Does not stop current. */
  setGain(musicMuted: boolean, volume: number): void;
}
```

## Behavioral contract

| # | Given | When | Then |
|---|-------|------|------|
| C1 | not unlocked | `setTrack("menu")` | nothing audible; `current` stays null; intent stored |
| C2 | intent `"menu"` stored | `unlock()` resolves + buffer loaded | `menu` starts looping; `current === "menu"` |
| C3 | unlocked, `current === "menu"` | `setTrack("race")` | `menu` stops, `race` starts looping; `current === "race"` |
| C4 | unlocked, `current === "race"` | `setTrack("race")` | no restart; loop continues seamlessly |
| C5 | unlocked, `current === "race"` | `setTrack(null)` | playback stops; `current === null` |
| C6 | unlocked, `current === "menu"` | `setGain(true, 0.6)` | music inaudible; `current` still `"menu"` (resumes on unmute) |
| C7 | any state | track file 404 / decode fails | silent for that id; no throw; engine still usable |
| C8 | unlocked, looping for 5+ min | (time passes) | track never auto-stops; loop is gapless (FR-005/SC-002) |

## Implementation notes (non-normative)

- WebAudio: `AudioBufferSourceNode` with `loop = true` → music `GainNode` →
  `destination`. Recreate the source node on each `setTrack` (buffer sources are
  one-shot objects); the buffer itself is cached after first decode.
- Own `AudioContext` separate from `SoundEngine` (see research R1).
- Optional short gain ramp (≈30–50ms) on switch to avoid clicks; not required by
  the contract.

## FakeMusicEngine (test double)

Records calls for assertions; no real audio.

```ts
// src/lib/sound/FakeMusicEngine.ts
export class FakeMusicEngine implements MusicEngine {
  isUnlocked = false;
  current: MusicTrackId | null = null;
  trackHistory: (MusicTrackId | null)[] = [];
  gainHistory: { musicMuted: boolean; volume: number }[] = [];
  // unlock() flips isUnlocked and applies last desired; setTrack records + (if unlocked) sets current; setGain records.
}
```
