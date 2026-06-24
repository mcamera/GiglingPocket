# Quickstart: Background Music

## What this feature adds

- Looping background music that follows game state: **menu** track on menus,
  **race** track during live races and replays, **final-standings** track on the
  results screen; menu track resumes when you leave a race.
- SETTINGS: independent **MUSIC** and **SFX** mute toggles (covers music-only,
  SFX-only, mute-all). Shared VOLUME unchanged. Choices persist in `gp.prefs`.
- Smaller `menu.mp3` / `race.mp3` (re-encoded under 1MB).

## Asset prep (one-off, before/with implementation)

```bash
cd public/music
# keep originals (gitignored) so the step is repeatable
cp menu.mp3 menu.orig.mp3 && cp race.mp3 race.orig.mp3
ffmpeg -y -i menu.orig.mp3 -codec:a libmp3lame -b:a 96k -ar 44100 menu.mp3
ffmpeg -y -i race.orig.mp3 -codec:a libmp3lame -b:a 96k -ar 44100 race.mp3
# verify both < 1MB
ls -l menu.mp3 race.mp3   # expect ~0.91MB and ~0.51MB
```
Add `public/music/*.orig.mp3` to `.gitignore`; commit only the optimized files.

## Code touch-points

| File | Change |
|------|--------|
| `src/lib/sound/MusicEngine.ts` | NEW — WebAudio looping engine (see contracts/music-engine.md) |
| `src/lib/sound/FakeMusicEngine.ts` | NEW — test double |
| `src/lib/sound/musicContext.ts` | NEW — `MusicTrackId`, `RacePhase`, `musicContextFor()` |
| `src/lib/prefs/PreferenceStore.ts` | MODIFIED — add `sound.musicMuted` (default false) |
| `src/hooks/useBackgroundMusic.ts` | NEW — owns engine, `setTrack` on context change, syncs gain |
| `src/components/console/ConsoleShell.tsx` | MODIFIED — derive context, unlock+wire music, `handleToggleMusicMute`, settings focusCount 4 |
| `src/components/console/screens/SettingsScreen.tsx` | MODIFIED — MUSIC + SFX rows |
| `src/components/console/screens/LiveRaceScreen.tsx` | MODIFIED — emit `onPhaseChange("racing"|"standings")` |

## Manual verification (maps to acceptance scenarios)

1. PRESS START → on HOME the **menu** track loops (US1 #1). No audio before START (SC-006).
2. Open a live race or a replay → **race** track takes over and loops (US1 #2).
3. Let it finish → FINAL STANDINGS appears → **final-standings** track plays (US1 #3).
4. Press B back to a menu → **menu** track resumes (US1 #4).
5. Navigate HOME ↔ SPECTATOR menus → menu track keeps playing, no restart (US1 #5).
6. SETTINGS → MUSIC OFF: music silent, navigation blips still play (US2 #1).
7. SETTINGS → SFX OFF: blips silent, music still plays (US2 #2). Both OFF = silence (US2 #3).
8. Reload the app → mute choices restored (US2 #5, SC-004).
9. `ls -l public/music/{menu,race}.mp3` → each < 1MB (US3, SC-005).

## Tests (Vitest — non-UI only)

- `tests/unit/musicContext.test.ts` — `musicContextFor` mapping for every screen +
  both race phases (boot/pre-unlock → null).
- `tests/unit/musicPrefs.test.ts` — `musicMuted` defaults to false on legacy/missing
  blob; round-trips through `write`/`read`; `muted` semantics unchanged.
- Existing `tests/unit/soundSetting.test.ts` stays green (untouched).

## Commands

```bash
npm test && npm run lint
```
