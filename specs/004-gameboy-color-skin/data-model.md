# Phase 1 Data Model: GameBoy Color UI skin

This feature has no backend or persisted domain data beyond the existing theme preference. The "model" here is the type-level + CSS-token contract for the new skin.

## Entity: ThemeId (extended)

```ts
// src/lib/theme/theme.ts
export type ThemeId = "gbc" | "16bit" | "dmg";
```

- **Added value**: `gbc` (GameBoy Color skin).
- **Default**: `gbc`.
- **Cycle order**: `gbc → 16bit → dmg → gbc` (see `cycleTheme`).
- **Validation**: any value not in the union is treated as `gbc`.

### Operation: cycleTheme

```ts
export function cycleTheme(current: ThemeId): ThemeId; // returns the next theme in cycle order
```

Replaces the former binary `toggleTheme`. Pure function; order is fixed.

## Entity: StoredPrefs.theme (widened)

```ts
// src/lib/prefs/PreferenceStore.ts
export interface StoredPrefs {
  theme: ThemeId;                 // union widened to include "gbc"
  sound: { muted: boolean; volume: number };
}

const DEFAULTS: StoredPrefs = {
  theme: "gbc",                   // was "16bit"
  sound: { /* unchanged */ },
};
```

- **Parse rule**: `parsed.theme ∈ {"gbc","16bit","dmg"} ? parsed.theme : DEFAULTS.theme`.
- **Migration**: forward-compatible — previously persisted `"16bit"`/`"dmg"` remain valid and are preserved (an existing user's explicit choice is not overridden). Only *unset/unknown* resolves to `gbc`.
- **Persistence key**: existing `gp.prefs` (unchanged).

### State transition

```
(no stored theme) ──load──▶ gbc (default)
gbc ──cycle──▶ 16bit ──cycle──▶ dmg ──cycle──▶ gbc
any state ──persist──▶ gp.prefs.theme   (applied pre-hydration on next load, no flash)
```

## Entity: Skin (CSS token set)

Lives in `globals.css` as the `[data-theme="gbc"]` block. Two groups:

| Token group | Examples | Consumed by |
|-------------|----------|-------------|
| Screen palette — Mario (existing names) | `--color-screen`, `--color-ground`, `--color-ink`, `--color-ink-muted`, `--color-highlight` | Screen background + option/selection screens; `--color-highlight` drives the selector arrow (`FocusCursor`). Background/accents retheme, content stays legible (FR-006) |
| Hardware palette — yellow GBC (fallback) | `--color-chassis`, `--color-btn-face`, `--color-btn-shadow`, `--color-btn-action`, `--color-btn-label` | CSS fallback for chassis/buttons when the `--skin-*` image is absent; yellow-GBC look (FR-014) |
| Skin asset URLs (new, gbc-only) | `--skin-chassis`, `--skin-dpad`, `--skin-a`, `--skin-b`, `--skin-start`, `--skin-select` | `Chassis.tsx` / chassis background — yellow GBC imagery; unset on other themes → CSS fallback (FR-011) |

Concrete starting values are in `research.md` D6; the asset URL → file mapping is in `contracts/asset-manifest.md`.

## Entity: SkinAsset (static files, no runtime type)

Each control/region maps to one PNG under `public/skins/gbc/`. Attributes: `region` (which control), `file`, `dimensions`, `transparency`, `fallback` (CSS rendering when absent). Full inventory + generation prompts in `contracts/asset-manifest.md`.

| region | file | transparency |
|--------|------|--------------|
| chassis/background | `chassis-bg.png` | opaque |
| d-pad | `dpad.png` | transparent |
| A button | `btn-a.png` | transparent |
| B button | `btn-b.png` | transparent |
| Start button | `btn-start.png` | transparent |
| Select button | `btn-select.png` | transparent |

Pressed states are **not** assets — they are CSS state derived from the idle asset (research D2/D3).

## Entity: ControlState (UI-only, ephemeral)

Per control: `idle | pressed`. `pressed` while pointer/key is active, returns to `idle` on release. Never persisted. Accessible name is constant regardless of state/skin (`A`, `B`, `Up/Down/Left/Right`, `Select`, `Start`). See `contracts/controls.md`.
