# Phase 0 Research: Background Music

## R1. Looping playback technology — WebAudio buffer loop vs HTMLAudioElement

**Decision**: Use the Web Audio API with `AudioBufferSourceNode.loop = true` routed
through a dedicated music `GainNode`. A new `MusicEngine` owns its own
`AudioContext` (parallel to the existing SFX `SoundEngine`).

**Rationale**:
- FR-005 / SC-002 require **gapless** loops. `AudioBufferSourceNode` with `loop`
  is sample-accurate and seam-free, even for tracks not authored as perfect loops.
  `HTMLAudioElement.loop` re-seeks to 0 and frequently inserts an audible gap.
- A separate `GainNode` gives **independent music mute** (set gain to 0) without
  touching the SFX bus — directly satisfies FR-008/FR-009.
- Crossfade/instant-stop on context switch is trivial via gain ramps.

**Alternatives considered**:
- *HTMLAudioElement (`<audio loop>`)*: simplest API, but gappy loops and clumsy
  per-channel muting; rejected on the gapless requirement.
- *Single shared AudioContext refactored out of SoundEngine*: cleaner long-term,
  but a larger refactor that touches the SFX engine and risks its regression test
  (Principle VI / test stability). Rejected for the sprint; two `AudioContext`s are
  acceptable in practice (browsers allow several; we hold exactly two).

## R2. Audio unlock / autoplay policy

**Decision**: `MusicEngine.unlock()` is called from the same PRESS START gesture
that already unlocks SFX (`ConsoleShell.handleStart`). Before unlock, the engine is
a silent no-op and never throws. After unlock, the engine starts the track matching
the current context.

**Rationale**: Browsers block audio before a user gesture (FR-007, SC-006). Reusing
the existing gesture avoids a second prompt and keeps one unlock path. The existing
`unlock()` is fire-and-forget with a pending-queue pattern; the music engine mirrors
this: remember the desired track and start it once unlocked + loaded.

**Alternatives considered**: A separate "tap to enable music" prompt — rejected as
redundant UX; the console already has a START gate.

## R3. Playback-context detection (which track should play)

**Decision**: A pure function `musicContextFor(screen, racePhase)` →
`"menu" | "race" | "final-standings" | null`. `ConsoleShell` computes it each
render from `navState.screen` and a `racePhase` signal:
- `screen !== "live-race"` → `menu`.
- `screen === "live-race"` and phase `"racing"` → `race`.
- `screen === "live-race"` and phase `"standings"` → `final-standings`.

`LiveRaceScreen` already distinguishes the racing scene (`sceneActive`) from the
FINAL STANDINGS view (`done && standingsReady` / resolved|cancelled). It emits this
as a minimal `onPhaseChange("racing" | "standings")` callback (via `useEffect`),
lifting only the boolean phase — no race data leaves the screen.

**Rationale**: Keeps track selection as testable pure logic (Vitest), keeps the
race-state machine ownership inside `LiveRaceScreen`, and avoids duplicating race
status parsing in the shell. Live races and replays share the `live-race` screen,
so both naturally map to the `race` context (spec: race track covers both).

**Alternatives considered**:
- *Compute context entirely in ConsoleShell from race status*: would require the
  shell to subscribe to `useLiveRace`, duplicating logic and adding a second poll.
  Rejected.
- *Drive music from inside LiveRaceScreen*: scatters audio control across screens
  and complicates the menu-resume transition. Rejected — single controller in shell.

## R4. Mute model in SETTINGS (three states)

**Decision**: Two independent toggles — **MUSIC** and **SFX** — replacing the single
`MUTE` row. `SFX` reuses the existing `sound.muted` flag/behavior; `MUSIC` uses a
new `sound.musicMuted` flag. Their combinations yield all three requested states
(music-only, SFX-only, all). The shared `VOLUME` slider is unchanged and acts as a
master for both buses.

**Rationale**: Two booleans are clearer than a tri-state cycle and map cleanly to
two gain buses. Reusing `sound.muted` for SFX preserves existing behavior and the
existing SFX regression test (test stability). `SETTINGS_ITEMS`/`focusCount` grows
from 3 to 4 (THEME, MUSIC, SFX, VOLUME).

**Alternatives considered**: A single MUTE row cycling none→music→sfx→all — more
state to reason about and less discoverable; rejected.

## R5. MP3 compression for `menu.mp3` and `race.mp3`

**Decision**: Re-encode both with LAME at **96 kbps CBR**, 44.1 kHz stereo, replacing
the files in `public/music/`. Leave `final-standings.mp3` as-is.

Measured (ffprobe / ffmpeg on the provided files):

| File | Original | Bitrate | @96 kbps | < 1MB |
|------|----------|---------|----------|-------|
| menu.mp3 | 1.69 MB | 179 kbps | ~0.91 MB | ✅ |
| race.mp3 | 1.07 MB | 207 kbps | ~0.51 MB | ✅ |
| final-standings.mp3 | 0.36 MB | 197 kbps | — (kept) | already ✅ |

Command (one-off, not a runtime dep):
```bash
ffmpeg -y -i menu.orig.mp3 -codec:a libmp3lame -b:a 96k -ar 44100 menu.mp3
ffmpeg -y -i race.orig.mp3 -codec:a libmp3lame -b:a 96k -ar 44100 race.mp3
```

**Rationale**: 96 kbps brings both well under the 1MB gate (FR-013, SC-005) with
fidelity acceptable for looping background music. Since size is bitrate-driven for
CBR, mono would not shrink files further at the same bitrate, so stereo is kept.

**Alternatives considered**:
- *128 kbps*: menu stays ~1.21 MB — fails the 1MB gate. Rejected.
- *VBR `-q:a` 5–6*: comparable size, less predictable per-file; CBR 96k chosen for
  a deterministic, verifiable target. May revisit if a seam/quality issue appears.
- *Mono downmix*: no size win under CBR and loses stereo image; rejected.

> Keep an untracked copy of the originals (e.g. `*.orig.mp3`, gitignored) during
> encoding so the step is repeatable; only the optimized files are committed.

## R6. PWA caching of audio assets

**Decision**: Do **not** add the music files to the precache manifest. Let them be
fetched on demand and served by Serwist's `defaultCache` runtime caching.

**Rationale**: Force-precaching ~1.4MB of audio would bloat the install/first-load
(Principle VI — keep ship-ready and light). Runtime caching still makes tracks
available offline after first play. `src/app/sw.ts` already uses
`precacheEntries: self.__SW_MANIFEST` + `runtimeCaching: defaultCache`; `public/`
audio is not auto-precached by the Next manifest, so no change is needed beyond
confirming the files aren't manually added to the manifest.

**Alternatives considered**: Precaching all tracks for instant playback — rejected
on install-size grounds; the menu track loads during the START/boot window anyway.

## Open questions

None. All spec [NEEDS CLARIFICATION] were resolved via Assumptions in the spec;
no new unknowns surfaced during design.
