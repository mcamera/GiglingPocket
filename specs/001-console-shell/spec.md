# Feature Specification: Console Shell

**Feature Branch**: `001-console-shell`
**Created**: 2026-06-16
**Status**: Draft
**Input**: User description: "Build the GiglingPocket console shell — the foundational hardware-like frame that every later screen plugs into (Phase P1). Boot screen, 16-bit handheld chassis with D-pad/A/B/Start/Select, focus navigation with per-interaction SFX, navigable home menu with coming-soon placeholders, 16-bit default theme + optional DMG toggle, persistent sound controls, installable offline PWA. Excludes racing data, rosters, leaderboard, wallet, and onchain."

## User Scenarios & Testing *(mandatory)*

> **Label note**: The `P1/P2/P3` here are **user-story priorities within this feature**.
> They are distinct from the project's **phases** `P1–P4` (console / spectator / player /
> hatchery) in `ROADMAP.md`. This whole feature is project phase 1 (the console shell).

### User Story 1 - Power on and explore the console (Priority: P1)

A first-time visitor opens the hosted URL and is greeted by a retro power-on
sequence: a brand splash with a boot sound, settling into the console's home
screen framed by a handheld device. They move a visible focus cursor through the
menu using the on-screen D-pad or their keyboard arrows, hearing a distinct sound
on each move and selection, and feel like they are holding a 90s handheld.

**Why this priority**: This is the product's identity and its entire value in
Phase P1. Without a navigable, sounding, good-looking console frame, no later mode
(spectator, player, hatchery) has a home. It is the minimum that is independently
demoable and submittable.

**Independent Test**: Load the app, watch the boot sequence complete, and navigate
the home menu end-to-end with both the on-screen buttons and the keyboard, confirming
focus is always visible and each interaction produces sound. No network or accounts
required.

**Acceptance Scenarios**:

1. **Given** a fresh visit, **When** the app loads, **Then** a boot splash plays and
   transitions to the home screen within a few seconds; the boot sound plays as soon as
   audio is unlocked (see FR-013), not necessarily before the first interaction.
2. **Given** the home screen, **When** the user presses D-pad up/down (or arrow
   keys), **Then** the focus cursor moves to the adjacent menu entry and a navigate
   sound plays, with the focused entry clearly highlighted.
3. **Given** a focused menu entry, **When** the user presses the A button (or
   confirm key), **Then** a confirm sound plays and the corresponding screen opens.
4. **Given** any screen other than home, **When** the user presses the B button (or
   back key), **Then** a back sound plays and the user returns to the previous screen.
5. **Given** the user has navigated into a screen, **When** they continue using only
   the keyboard, **Then** every action available via the on-screen buttons is also
   reachable via keyboard.

---

### User Story 2 - Reach the modes that are coming later (Priority: P2)

The visitor selects "Spectator" or "Player" from the home menu and, since those
modes are not built yet, lands on a tasteful, on-brand "coming soon" screen that
explains what will live there, then returns to the menu. The shell is fully
navigable today even though later phases are unbuilt.

**Why this priority**: It makes the shell feel complete and intentional rather than
broken, and it communicates the product's roadmap to judges during the demo. It is
secondary because it depends on the navigation frame from User Story 1.

**Independent Test**: From the home menu, open each placeholder mode entry, confirm
a "coming soon" screen appears with a short description, and confirm Back returns to
the home menu — with no dead ends or errors.

**Acceptance Scenarios**:

1. **Given** the home menu, **When** the user selects a not-yet-built mode, **Then**
   a "coming soon" screen for that mode is shown with a brief description of its
   future purpose.
2. **Given** a "coming soon" screen, **When** the user presses Back, **Then** they
   return to the home menu with the previously focused entry still focused.
3. **Given** any placeholder screen, **When** it is displayed, **Then** no broken
   links, errors, or empty states are presented to the user.

---

### User Story 3 - Make it mine: theme and sound settings (Priority: P3)

The visitor opens Settings and switches between the default 16-bit color theme and
an optional monochrome DMG (classic Gameboy) theme, seeing the change apply instantly
across the whole device. They also mute the sound or change its volume. On their next
visit, their theme and sound choices are remembered.

**Why this priority**: It deepens the experience and showcases the art direction
(including the DMG easter egg) and the sound system's controllability, but the console
is already demoable without it. It also satisfies accessibility/comfort expectations
(users can silence audio).

**Independent Test**: In Settings, toggle the DMG theme and confirm the entire UI
recolors instantly; toggle back. Mute sound and confirm interactions are silent.
Reload the page and confirm both choices persisted.

**Acceptance Scenarios**:

1. **Given** the default 16-bit theme, **When** the user enables the DMG theme,
   **Then** the entire console recolors to monochrome instantly without reload.
2. **Given** the DMG theme is on, **When** the user reloads the app, **Then** the DMG
   theme is still applied (the default for a brand-new visitor is the 16-bit theme).
3. **Given** sound is on, **When** the user mutes it, **Then** subsequent interactions
   produce no sound, and the muted state persists across reloads.
4. **Given** sound is muted, **When** the user sets a non-zero volume, **Then**
   interaction sounds play at the chosen level.

---

### Edge Cases

- **Autoplay restrictions**: Browsers block audio before a user gesture. The boot
  sound and SFX MUST NOT error; audio either starts muted and unlocks on the first
  interaction, or the boot sound plays only after the first gesture, with no console
  errors and no broken boot visuals.
- **Reduced motion**: Users who prefer reduced motion MUST get a shortened or static
  boot sequence and minimized animation, while still reaching the home screen.
- **Small / large viewports**: The handheld frame MUST remain usable and legible from
  small phones to large desktops without clipping controls or the screen viewport.
- **Touch-only devices**: On devices without a physical keyboard, the on-screen D-pad
  and buttons MUST be fully operable by tap.
- **Offline / repeat visit**: After the first successful load, opening the app with no
  network MUST still show the boot sequence and a fully navigable shell.
- **First-ever visit defaults**: With no stored preferences, the app defaults to the
  16-bit theme with sound enabled at a sensible default volume.
- **Rapid input**: Holding or rapidly pressing direction keys MUST not overshoot
  unpredictably or stack overlapping sounds into noise.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: On load, the app MUST present a power-on boot sequence (brand splash +
  boot sound) that automatically transitions to the home screen. The boot sound is
  subject to the audio-unlock rule (FR-013) and MAY be deferred until audio is unlocked.
- **FR-002**: The app MUST render a handheld console chassis surrounding a central
  "screen" viewport, including an on-screen D-pad and A, B, Start, and Select buttons
  as part of the device.
- **FR-003**: Users MUST be able to navigate all interactive content using the on-screen
  D-pad/buttons AND equivalent keyboard controls, with full parity between the two.
- **FR-004**: A focus cursor MUST always be visible, indicating the currently selected
  item; navigation MUST move focus predictably between adjacent items.
- **FR-005**: Each interaction MUST play a distinct sound: at minimum navigate, confirm
  (A), back (B), boot, and error.
- **FR-006**: The home screen MUST present a menu of entries representing current and
  future modes (e.g. Spectator, Player, Settings).
- **FR-007**: Selecting a not-yet-built mode MUST open a "coming soon" screen that
  briefly describes the mode's future purpose and offers a way back to the home menu.
- **FR-008**: The default theme MUST be the 16-bit color palette; a monochrome DMG
  theme MUST be available only as an optional toggle and MUST never be the default.
- **FR-009**: Switching themes MUST apply instantly across the entire console without a
  reload, and the selected theme MUST persist across sessions.
- **FR-010**: Users MUST be able to mute/unmute and adjust the volume of interaction
  sounds, and these preferences MUST persist across sessions.
- **FR-011**: The app MUST be installable as a PWA (manifest + icons) and offer an
  "Add to Home Screen" capable experience.
- **FR-012**: After first load, the app shell (boot, chassis, navigation, settings,
  placeholders) MUST load and be fully navigable offline.
- **FR-013**: The app MUST handle browser autoplay restrictions gracefully, never
  erroring or breaking the boot visuals when audio cannot start automatically.
- **FR-014**: The app MUST honor a user's reduced-motion preference by minimizing or
  shortening animations while remaining fully usable.
- **FR-015**: The console MUST remain usable and legible across small mobile and large
  desktop viewports, and be operable by touch on devices without a keyboard.
- **FR-016**: A retro/pixel typographic and visual language MUST be applied consistently
  across every screen of the shell.
- **FR-017**: The shell MUST NOT include or require any racing data, rosters, leaderboard,
  wallet connection, authentication, or onchain interaction; placeholder content stands in
  for those future modes.
- **FR-018**: The Start and Select buttons MUST have defined behavior: Start opens the
  Settings screen from anywhere; Select toggles the theme (16-bit ↔ DMG). Until their
  targets exist in the build, they are safe no-ops (never errors).

### Key Entities

- **Console Theme**: The active visual identity. Two variants — "16-bit" (default) and
  "DMG" (optional monochrome). Persisted per user.
- **Sound Setting**: The user's audio preference — muted state and volume level.
  Persisted per user.
- **Menu Entry**: A home-screen item representing a mode. Has a label, a state
  (available vs. coming-soon), and a destination screen (real screen or coming-soon
  placeholder).
- **Navigation Focus**: The currently selected interactive item within the active
  screen, used to drive D-pad/keyboard movement and confirmation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor can go from opening the URL to navigating the home
  menu in under 5 seconds, without instructions.
- **SC-002**: 100% of interactive elements in the shell are reachable and operable using
  only the keyboard, and separately using only the on-screen controls.
- **SC-003**: Every defined interaction (navigate, confirm, back, boot, error) produces
  its corresponding sound when sound is enabled, and none when muted.
- **SC-004**: Switching to the DMG theme recolors the entire console within 1 second and
  with no page reload; the choice survives a reload.
- **SC-005**: Theme and sound preferences persist across at least one full close-and-reopen
  cycle for 100% of test runs.
- **SC-006**: On a supported mobile browser, a user can install the app to their home
  screen and launch it as a standalone app (no browser chrome).
- **SC-007**: After one online visit, the app loads and is fully navigable with the
  network disabled.
- **SC-008**: The console remains usable with no clipped controls or unreadable text from
  a 320px-wide screen up to a 1920px-wide screen.
- **SC-009**: No console errors occur during boot, navigation, theme switching, or sound
  toggling in a standard run, including when audio autoplay is blocked.
- **SC-010**: Five of five unfamiliar testers can, without guidance, navigate to a
  "coming soon" mode and return to the home menu.

## Assumptions

- The 16-bit aesthetic targets a SNES / Mega Drive vibe (rich color, sprite shading),
  not a monochrome look; DMG is strictly an opt-in alternative.
- Preferences (theme, sound) are stored locally on the user's device; no accounts or
  server-side profiles exist in this phase.
- "Coming soon" placeholders are intentionally content-light; the real Spectator, Player,
  and Hatchery screens arrive in later phases (P2–P4) and are out of scope here.
- A small set of original/royalty-free chiptune-style SFX is sufficient; exact sound
  design is a craft detail, not a scope driver.
- Modern evergreen browsers (desktop + mobile) are the support target; legacy browsers
  are out of scope.
- The app is deployed as a static-capable web app to a hosting platform that supports
  PWAs (per the project constitution).
