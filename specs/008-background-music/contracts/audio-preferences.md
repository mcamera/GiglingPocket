# Contract: Audio Preferences & SETTINGS UI

## PreferenceStore extension

`StoredPrefs.sound` gains `musicMuted`. The store interface
(`read()` / `write(patch)`) is unchanged in shape.

```ts
interface StoredPrefs {
  theme: "gbc" | "16bit" | "dmg";
  sound: { muted: boolean; musicMuted: boolean; volume: number };
}
```

### Parse/default contract (`parsePrefs`)

| Stored value of `sound.musicMuted` | Parsed result |
|------------------------------------|---------------|
| `true` / `false` | as-is |
| missing (legacy `gp.prefs`) | `false` (default) |
| non-boolean | `false` (default) |

- `DEFAULTS.sound` becomes `{ muted: false, musicMuted: false, volume: 0.6 }`.
- `write({ sound })` persists the whole `sound` object (existing merge behavior).
- `muted` and `volume` semantics/validation are unchanged.

## SETTINGS screen UI contract

`SettingsScreen` replaces the single `MUTE` row with two rows; order:

```
THEME    < GBC / 16-BIT / DMG >
MUSIC    < ON / OFF >        # OFF = music muted (sound.musicMuted = true)
SFX      < ON / OFF >        # OFF = SFX muted   (sound.muted = true)
VOL      [████░░░░] ◀ ▶
```

- `SETTINGS_ITEMS` = `["THEME", "MUSIC", "SFX", "VOLUME"]`; `focusCount` 3 → 4
  (update `screenDefaults("settings")` in `ConsoleShell`).
- New props: `onToggleMusicMute: () => void`; existing `onToggleMute` now labeled
  **SFX**. `sound` prop type extends to include `musicMuted`.
- "ON/OFF" display: showing **ON** means the channel is audible (i.e. label tracks
  audibility, not the mute flag) — `MUSIC ON` ⇔ `musicMuted === false`. Keep the
  existing MUTE row's display convention consistent across both rows.
- A SELECT/A on MUSIC toggles `sound.musicMuted`, persists, updates React state,
  plays the `confirm` SFX, and the music bus reflects it within 1s (SC-003).

> Display-label note: the existing row renders `sound.muted ? "ON" : "OFF"` under a
> "MUTE" label. When relabeling to **SFX/MUSIC** (audibility), invert to
> `muted ? "OFF" : "ON"`. Confirm the final wording during implementation so the
> on-screen state is unambiguous; the binding requirement is that the three mute
> combinations are all reachable and clearly indicated (FR-008/009/010).

## ConsoleShell wiring contract

- Add `handleToggleMusicMute` mirroring `handleToggleMute` but on `musicMuted`.
- Derive `musicContextFor(navState.screen, racePhase)` and call
  `musicEngine.setTrack(...)` on change (via `useBackgroundMusic`).
- `handleStart` also calls `musicEngine.unlock()` alongside SFX `unlock()`.
- On any change to `sound.muted` / `sound.musicMuted` / `volume`, call both
  `soundEngine.setGain(muted, volume)` (existing) and
  `musicEngine.setGain(musicMuted, volume)` (new).
- `LiveRaceScreen` receives an `onPhaseChange(phase: "racing" | "standings")`
  prop and emits it from a `useEffect` keyed on its existing scene/standings state.
