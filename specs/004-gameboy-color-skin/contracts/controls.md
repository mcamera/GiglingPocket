# Contract: Controls — Pressed State, Cycle, Accessibility

Covers the interactive console controls under the `gbc` skin and the theme cycle. Applies to `Chassis.tsx`, `useTheme.ts`, and `SettingsScreen.tsx`.

## 1. Controls in scope

`Up`, `Down`, `Left`, `Right` (d-pad), `A`, `B`, `Select`, `Start`.

## 2. Visual rendering

| Theme | Rendering |
|-------|-----------|
| `gbc` | Control face uses the matching `--skin-*` image; if the var is unset or the image fails to load, fall back to current CSS button styling. |
| `16bit`, `dmg` | Existing CSS button styling (unchanged). |

The chassis background uses `--skin-chassis` under `gbc` only. Hardware (chassis + buttons) reads as a **yellow GameBoy Color** (FR-014).

**Selector arrow (`FocusCursor`)**: the on-screen selection cursor — the "seta seletora" — is part of the **Mario-colored screen domain** (FR-006), not the hardware. Under `gbc` it MUST use `--color-highlight` (Mario red) so the selection reads as nostalgic Mario, while the physical buttons stay yellow-GBC.

## 3. Pressed state (FR-007, FR-008, FR-013, SC-004)

- **States**: `idle` ↔ `pressed`. `pressed` is active while pointer/touch/key is held; returns to `idle` on release/`keyup`/`pointercancel`/`blur`.
- **Effect (default)**: `transform: translateY(2px)` + `filter: brightness(0.8)` + inset shadow, transition ≤ 80 ms. D-pad: the pressed arm tilts via a small directional transform.
- **Effect (`prefers-reduced-motion: reduce`)**: no transform/transition; apply only the instant `brightness`/inset change so feedback is still visible.
- **Non-blocking**: the underlying action fires on the same activation; the pressed visual MUST NOT gate, delay, or swallow it. Keyboard activation (Enter/Space or mapped keys) shows the pressed state too.
- **Robustness**: rapid repeated presses never leave a control stuck in `pressed` (release handlers on `pointerup`/`pointercancel`/`blur`/`keyup`).

## 4. Accessibility (FR-012)

- Every control keeps a stable accessible name regardless of theme/state: `A`, `B`, `Up`, `Down`, `Left`, `Right`, `Select`, `Start`.
- When an image renders the face, the accessible name comes from `aria-label` (image is decorative / `alt=""`), so screen readers are unaffected by the skin.
- Controls remain real focusable buttons; focus order and keyboard operation are unchanged from today.

## 5. Button semantics (FR-015 — Game Boy conventions)

Roles are distinct so no button duplicates another:

| Button | Action |
|--------|--------|
| D-pad (Up/Down/Left/Right) | Navigate / move focus (and Left/Right adjust values where relevant, e.g. volume) |
| A | Confirm / activate the focused item |
| B | Cancel / go back |
| START | Toggle the **Settings** menu from any screen — opens it, or closes it (back) when already in Settings |
| SELECT | Cycle the active theme globally (`gbc → 16bit → dmg → gbc`) |

Wired in `ConsoleShell.tsx` → `handleIntent` (START and SELECT are handled globally before screen-specific logic).

## 6. Theme cycle

- Both the Settings **THEME** control (A on its row) and the global **SELECT** button call `cycleTheme(current)` → `gbc → 16bit → dmg → gbc`.
- The Settings THEME control displays the **current** theme label: `GBC` / `16-BIT` / `DMG`.
- Change applies immediately (no reload) and persists to `gp.prefs` (FR-004, FR-005). On next load the pre-hydration script applies it with no flash.

## 7. Acceptance checks

1. Each of the 8 controls shows a distinct pressed state on touch, mouse, and keyboard, and returns to idle on release.
2. Pressing a control still triggers its action (navigation/select/etc.) every time.
3. Under reduced-motion, pressed feedback is visible but not animated.
4. THEME cycles through all three themes in order and the label matches the active theme.
5. Removing any `public/skins/gbc/*.png` leaves the corresponding control visible, labeled, and operable (CSS fallback).
6. Screen-reader names for all controls are identical across `gbc`/`16bit`/`dmg`.
7. START opens the Settings menu from any screen and closes it (back) when already in Settings.
8. SELECT cycles the theme from any screen; A still confirms (no conflict).
