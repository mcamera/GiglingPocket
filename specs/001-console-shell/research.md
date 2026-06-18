# Research: Console Shell (Feature 001)

**Date**: 2026-06-16 · **Branch**: `001-console-shell`
**Inputs**: spec.md, constitution v1.0.0. Lens: solo builder, ~10-day sprint,
experience-first but genuinely functional, lightweight, few dependencies, full
control over the audio-autoplay-unlock edge case.

---

## D1. PWA tooling

**Decision**: `@serwist/next` (Serwist) for the service worker + a hand-authored
`manifest.webmanifest` and icon set.

**Rationale**: Serwist is the actively maintained successor to `next-pwa`, with
first-class Next.js App Router support and a precache manifest injected at build
time — exactly what an offline-navigable app shell needs (FR-012, SC-007). It is a
single dev-time integration; runtime cost is just the generated worker. We keep the
manifest by hand so install metadata (name, icons, `display: standalone`,
`theme_color`) is explicit and reviewable (FR-011, SC-006).

**Alternatives considered**:
- `next-pwa`: effectively unmaintained for recent Next versions; risk of App Router
  friction late in a 10-day sprint. Rejected.
- Hand-rolled service worker: maximal control but more time spent on cache
  invalidation/versioning than the slice warrants. Rejected (cost > benefit here).

---

## D2. Sound / SFX engine

**Decision**: Raw **Web Audio API** behind a thin project-owned `SoundEngine`
interface; SFX preloaded as decoded `AudioBuffer`s and played through a single
`GainNode` master bus.

**Rationale**: Web Audio gives precise control over the autoplay-unlock edge case
(FR-013): we create/resume the `AudioContext` on the first user gesture and route
everything through one gain node, so global mute/volume (FR-010) is one value and
rapid input can be debounced/voice-capped to avoid noise stacking (edge case). No
runtime dependency. The thin interface satisfies the constitution's "wrap external
boundaries" rule and keeps SFX logic unit-testable with a fake engine.

**Alternatives considered**:
- Howler.js: simplest API, but adds weight and hides the context-unlock timing we
  specifically need to control. Rejected (we own the one edge case it would obscure).
- `HTMLAudioElement` pool: easy, but imprecise volume bus, harder concurrent
  playback, and clunky autoplay handling. Rejected.

---

## D3. D-pad / keyboard focus navigation

**Decision**: A custom **roving-tabindex focus model** — a `useConsoleInput` hook
plus a small focus registry per screen — driving a single, always-visible focus
cursor.

**Rationale**: The shell is list/menu-centric (vertical menus, settings rows), so
full spatial navigation is overkill. A roving-tabindex registry gives guaranteed
keyboard ⇄ on-screen-control parity (FR-003, SC-002) because both the D-pad taps and
the arrow keys dispatch the same input intents (Up/Down/Left/Right/A/B/Start/Select)
into one reducer. Always-visible focus (FR-004) is a styling concern on the focused
registry item, independent of the browser's native `:focus`.

**Alternatives considered**:
- Spatial-navigation library (e.g. `@noriginmedia/norigin-spatial-navigation`):
  powerful for free-form 2D grids we don't have yet; extra dependency + learning
  curve. Rejected for P1 (revisit if P2 rosters need 2D grid nav).
- Native DOM `tabindex` + `:focus` only: loses the "console input intent" abstraction
  and makes on-screen buttons vs. keyboard diverge. Rejected.

---

## D4. Preference persistence (theme + sound)

**Decision**: `localStorage` behind a thin `PreferenceStore` interface, read
synchronously on the client before first paint to avoid a flash.

**Rationale**: Preferences are local-only, no accounts (spec Assumptions). A tiny
inline boot script applies the persisted theme to the root element before React
hydrates, preventing a 16-bit→DMG flash (FR-009, SC-005). The interface keeps
persistence mockable for tests (named fake store) per Development Standards.

**Alternatives considered**:
- Cookies: would be sent to the server for no benefit (static app); larger and
  clunkier API. Rejected.
- IndexedDB: overkill for two scalar prefs. Rejected.

**SSR note**: persistence is client-only; server renders the default 16-bit theme,
the pre-hydration script reconciles to the stored value.

---

## D5. Theme system (16-bit ↔ DMG instant switch) + typography

**Decision**: **CSS custom properties** for the palette, surfaced to Tailwind via
theme tokens (e.g. `bg-screen`, `text-ink`), switched by a `data-theme` attribute on
`<html>` (`data-theme="16bit"` default, `data-theme="dmg"` opt-in). Pixel typography
via a self-hosted pixel font using `next/font/local`.

**Rationale**: Flipping one `data-theme` attribute re-resolves every CSS variable
instantly with no reload (FR-008, FR-009, SC-004). DMG is strictly opt-in because the
default attribute and the default stored preference are both `16bit`. Mapping the
variables into Tailwind tokens keeps components writing semantic classes, not raw
hex, so a third theme later is just another variable block. Self-hosting the font via
`next/font/local` keeps it offline-available (FR-012) and avoids a network font flash.

**Alternatives considered**:
- Tailwind `dark:` variant / class strategy: semantically wrong (this isn't
  light/dark) and awkward for >2 themes. Rejected.
- Separate compiled stylesheets per theme swapped at runtime: heavier, risks FOUC on
  switch. Rejected.

---

## D6. Boot sequence & reduced-motion (from spec edge cases)

**Decision**: A client `BootSequence` gate renders the splash, then reveals the home
screen. When `prefers-reduced-motion: reduce` is set, the animated splash is replaced
by a brief static splash (≈1 boot frame) and animation is minimized; the boot SFX
still plays only after audio unlock (D2). Boot completes to home within a few seconds
(FR-001, FR-014, SC-001).

**Rationale**: Honors reduced-motion (FR-014) without a separate code path beyond a
media-query branch; keeps time-to-interactive low (SC-001).

---

## D7. Responsive / touch behavior (320–1920px)

**Decision**: The chassis scales as a single aspect-locked unit centered in the
viewport; the on-screen D-pad/buttons are real tappable controls (not decorative).
At very small widths the device fills the viewport; at large widths it caps to a
comfortable max and centers. Inputs are pointer + keyboard from the same intent layer
(D3), so touch works for free.

**Rationale**: One layout that scales avoids divergent mobile/desktop code (FR-015,
SC-008) and guarantees touch parity because taps dispatch the same input intents.

---

## D8. Test setup (single command, non-UI logic)

**Decision**: **Vitest** as the single test runner (`npm test`), covering the non-UI
logic only: the input/navigation focus reducer, the `SoundSetting` state (mute/volume
clamping), and the `PreferenceStore` (serialize/deserialize, defaults) using a named
fake store. UI components are not unit-tested (Development Standards).

**Rationale**: Vitest aligns with the Vite/Next/TS toolchain, runs fast (F.I.R.S.T.),
and one command satisfies the constitution. Mapping tests to pure logic keeps them
deterministic and cheap in a 10-day budget.

**Alternatives considered**:
- Jest: heavier config with ESM/TS in modern Next. Rejected for setup cost.
- Playwright E2E: valuable but time-expensive for P1; the quickstart manual checklist
  covers the end-to-end demo path instead. Deferred.

---

## Resolved unknowns

All Technical Context items are resolved; no `NEEDS CLARIFICATION` remain. Net new
runtime dependency footprint: **Serwist** (build/runtime worker) + a self-hosted
pixel font. Sound, navigation, theming, and persistence are dependency-free behind
thin project-owned interfaces.
