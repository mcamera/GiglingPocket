# Data Model: Console Shell (Feature 001)

This feature has **no backend and no remote data** (constitution: Spectator/data
phases come later). All "entities" are client-side state held in memory and, for
preferences, mirrored to `localStorage`. Types below are the source of truth for the
non-UI logic that is unit-tested.

---

## ConsoleTheme

Active visual identity.

| Field | Type | Rules |
| --- | --- | --- |
| `theme` | `"16bit" \| "dmg"` | Default `"16bit"`. `"dmg"` only via explicit user toggle. |

- Applied as `data-theme` on `<html>`; persisted (key `gp.theme`).
- Transition: `16bit ⇄ dmg` on toggle; instant, no reload (FR-009).
- Invalid/missing stored value → fall back to `"16bit"`.

## SoundSetting

User audio preference for the SFX bus.

| Field | Type | Rules |
| --- | --- | --- |
| `muted` | `boolean` | Default `false`. |
| `volume` | `number` | 0.0–1.0 inclusive. Default `0.6`. Values clamped to range. |

- Persisted (key `gp.sound`). Effective gain = `muted ? 0 : volume`.
- Setting a non-zero `volume` does not implicitly unmute; `muted` is independent.
- Invalid stored value → defaults; out-of-range `volume` → clamped (unit-tested).

## SfxId

Enumerated interaction sounds (FR-005).

```
"boot" | "navigate" | "confirm" | "back" | "error"
```

- Each maps to one preloaded audio asset. Unknown id → no-op + dev warning (never throws).

## MenuEntry

A home-screen item representing a mode.

| Field | Type | Rules |
| --- | --- | --- |
| `id` | `string` | Unique, stable. |
| `label` | `string` | Display text. |
| `state` | `"available" \| "coming-soon"` | Drives destination behavior. |
| `destination` | `ScreenId` | Real screen if available; else the coming-soon screen. |

- P1 home entries: `Spectator` (coming-soon), `Player` (coming-soon),
  `Settings` (available). Order is stable for predictable navigation.

## ScreenId

Navigable screens in the shell.

```
"boot" | "home" | "settings" | "coming-soon"
```

- `coming-soon` is parameterized by the originating `MenuEntry` (which mode).

## NavigationState

Per-screen focus + screen stack (drives D-pad/keyboard parity, D3).

| Field | Type | Rules |
| --- | --- | --- |
| `screen` | `ScreenId` | Current screen. |
| `stack` | `ScreenId[]` | Back history; `B` pops, returning focus to prior item. |
| `focusIndex` | `number` | Index into the current screen's focusable registry. |
| `focusCount` | `number` | Number of focusable items on current screen (≥ 1). |

- `focusIndex` always in `[0, focusCount)`; movement clamps at ends (no wrap by
  default) — rapid input cannot overshoot (edge case).
- Input intents: `Up | Down | Left | Right | A | B | Start | Select`.
- `A` activates focused item; `B` pops `stack` (no-op on `home`); returning to a
  screen restores its previously focused index (US2 scenario 2).
- `Start` pushes the `settings` screen from anywhere (global shortcut). Handled in the
  reducer (pure navigation). No-op if already on `settings`.
- `Select` toggles the theme (16-bit ↔ DMG). This is a **caller-handled side effect**
  (theme + persistence), NOT a reducer transition — the reducer leaves `NavState`
  unchanged for `Select`. Both are safe no-ops before their targets exist (FR-018).

---

### State ownership & boundaries (per constitution)

- `ConsoleTheme`, `SoundSetting` → owned by a `PreferenceStore` boundary
  (localStorage). Thin interface, mockable.
- `SfxId` playback → owned by the `SoundEngine` boundary (Web Audio). Thin interface,
  mockable.
- `NavigationState` → pure reducer (`navReducer(state, intent)`), no I/O,
  fully unit-tested.
- `MenuEntry`/`ScreenId` → static config, no persistence.
