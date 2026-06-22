# Phase 0 Research: GameBoy Color UI skin

All Technical Context items were resolvable from the existing codebase and the clarified spec; there were no open `NEEDS CLARIFICATION` markers. This document records the design decisions and the rationale behind them.

## D1. Theme model: third `data-theme` value, image-driven

- **Decision**: Add `gbc` as a third value to the existing `ThemeId` union and `data-theme` attribute. The `gbc` theme is distinguished from `16bit`/`dmg` by also exposing **asset URL custom properties** (e.g. `--skin-chassis`, `--skin-dpad`, `--skin-a`) that the other themes leave unset.
- **Rationale**: The app already swaps look entirely through CSS custom properties keyed on `data-theme` (`globals.css`), with no per-theme component branching. Reusing that mechanism keeps the new skin additive, keeps the other themes untouched, and means most of the reskin is CSS + assets, not component rewrites.
- **Alternatives considered**:
  - *Separate React component tree for the GBC layout* — rejected: duplicates screen wiring, risks drift from the real (data-bearing) screens, and violates "experience over feature-bloat" given the deadline.
  - *Runtime image generation* — rejected: out of scope; images are supplied by the owner as static files.

## D2. Pressed-button feedback via CSS state (not idle/pressed image pairs)

- **Decision**: Generate **only idle** images for each control. The "pressed" state is produced in CSS: `:active` / a transient pressed class applies `translateY(+1–2px)` + `filter: brightness(0.8)` + an inset shadow. Under `prefers-reduced-motion: reduce`, drop the transform/transition and keep only the instant brightness/inset change.
- **Rationale**: Guarantees a pixel-consistent pressed state (DALL·E cannot reliably produce a matching idle/pressed pair), halves the asset count, and extends the pattern already in `Chassis.tsx` (`active:brightness-75`). Satisfies FR-007, FR-008, FR-013, SC-004 (< 100 ms because it is pure CSS state).
- **Alternatives considered**:
  - *Idle + pressed image pair per control* — rejected: ~2× assets, fragile visual matching, larger payload, slower to iterate before the deadline.
  - *JS-driven sprite swap* — rejected: more code, risks blocking the action (FR-008).

## D3. D-pad pressed direction

- **Decision**: One `dpad.png` image; per-direction press tilts via CSS transform on the pressed segment (e.g. pressing Up applies a small upward translate/scale to the d-pad image), with reduced-motion falling back to a brightness change on the active arm.
- **Rationale**: Avoids 4 extra directional images while still giving distinct per-direction feedback (FR-007). The four d-pad hit areas already exist as separate buttons in `Chassis.tsx`.

## D4. Default theme switch + persisted-value migration

- **Decision**: `DEFAULTS.theme = "gbc"`; the prefs parser accepts `"gbc" | "16bit" | "dmg"` and falls back to `gbc` for unknown/missing values. Users who previously persisted `16bit`/`dmg` keep their choice (those values remain valid). The pre-hydration inline script is updated to accept `gbc` so the default (and any persisted value) is applied with no flash.
- **Rationale**: Satisfies FR-002 (gbc default for new visitors) and FR-005 (no flash, persisted), while not resetting existing users' explicit preference.
- **Migration note**: No data rewrite needed — the union simply widens and the default changes. Old persisted values are forward-compatible.

## D5. Theme cycle order (3-way)

- **Decision**: `cycleTheme(current)` returns the next of `gbc → 16bit → dmg → gbc`. Replaces the binary `toggleTheme`. The Settings THEME control shows the current theme label (`GBC` / `16-BIT` / `DMG`) and advances on activation.
- **Rationale**: Matches the clarified decision (cycle, single control, no new screen). One control, minimal change to `SettingsScreen` and `useTheme`.

## D6. Two color domains — yellow GBC hardware + Mario screen

Per owner correction (2026-06-22), color is split into two domains: the **hardware** (chassis + physical buttons) reads as a **yellow GameBoy Color**; the **screen** (background, option/selection screens, selector arrow) reads as **Mario Bros** for nostalgia. The screen palette is a *background/accents* retheme, not a recolor of every content element (FR-006); content stays legible.

- **Decision (starting tokens, tunable during implementation)** for `[data-theme="gbc"]`:

  Screen domain — Mario (game viewport / option screens / selector):
  - `--color-screen: #5C94FC` (classic Mario sky blue — dominant screen background)
  - `--color-ground: #8B4513` / accent `#A0522D` (pronounced brown — ground/accents on option screens)
  - `--color-ink: #FFFFFF` (white text on blue, à la Mario HUD)
  - `--color-ink-muted: #F8D878` (coin yellow)
  - `--color-highlight: #E84C30` (Mario red — drives the selector arrow / focus cursor + active selection)

  Hardware domain — yellow GameBoy Color (CSS fallback for buttons; chassis is normally the image):
  - `--color-chassis: #FFD23F` (Dandelion-yellow GBC body — fallback if `--skin-chassis` absent)
  - `--color-btn-face: #6E2742` (classic GBC dark-maroon A/B fallback), `--color-btn-shadow: #3A1424`
  - `--color-btn-action: #6E2742`, `--color-btn-label: #FFF8E7`
- **Rationale**: Nostalgic Mario *inside the screen*, authentic yellow GBC *as the device*. Reusing the existing token names means the Mario screen palette applies wherever screens render with no per-screen edits, and the selector cursor (`FocusCursor.tsx`) picks up `--color-highlight` (Mario red). Button color tokens are fallback only — buttons normally render from the yellow-GBC images. White-on-blue + coin-yellow keeps content legible (SC-005); final values verified against WCAG AA during implementation.
- **Selector arrow**: the existing `FocusCursor` component is the "seta seletora" and MUST adopt the Mario highlight color under `gbc`.

## D7. Asset format, layout, and fallback

- **Decision**: PNG with transparency for controls; opaque PNG for the chassis background. Assets live in `public/skins/gbc/` and are referenced from CSS via `--skin-*` URL variables on `[data-theme="gbc"]`. Controls render with the image as a background/`<img>` over an accessible button; if the image fails to load or the var is unset (other themes), the control falls back to the existing CSS button styling. Layout uses the existing fl/grid positions in `Chassis.tsx`; the chassis image is a full-bleed background behind the same regions.
- **Rationale**: Satisfies FR-011 (graceful degradation) and FR-001. Keeping the DOM/positions identical across themes means only paint changes, preserving thumb reachability (FR-010) and a11y labels (FR-012).
- **Alternatives considered**: CSS `mask-image` for crisp recoloring — deferred; straightforward `<img>`/background is enough for the deadline.

## D8. Asset generation pipeline

- **Decision**: Six DALL·E prompts (chassis-bg, dpad, btn-a, btn-b, btn-start, btn-select), each with explicit pixel dimensions, transparency, and "centered single object, flat retro vector, transparent background" constraints. The owner generates them and drops the PNGs into `public/skins/gbc/`. Detailed prompts live in `contracts/asset-manifest.md`.
- **Rationale**: The user explicitly requested ready-to-paste DALL·E prompts with technical requirements. Keeping prompts in a contract file makes the asset boundary explicit and re-generatable.

## Open items deferred to implementation (non-blocking)

- Exact hex tuning for WCAG AA contrast on every screen (D6).
- Whether landscape/desktop gets letterboxing or a scaled handheld (portrait is the target; default to centered + max-width).
