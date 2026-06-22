# Feature Specification: GameBoy Color UI skin

**Feature Branch**: `004-gameboy-color-skin`  
**Created**: 2026-06-22  
**Status**: Draft  
**Input**: User description: "Full reskinned version of Gigling Racing — replace the existing plain theme with a rich GameBoy Color-style handheld UI built from AI-generated (DALL·E) image assets. The previous theme stays available as a switchable option. The game screen uses a cheerful Super Mario Bros-style palette (strong blue, pronounced brown). Pressing A/B, the d-pad, or Select/Start shows a pressed-button animation. Required images must be described with technical prompts the user can pass to DALL·E."

## Clarifications

### Session 2026-06-22

- Q: With GameBoy Color added there are three themes (gbc, 16bit, dmg) — how should switching work? → A: Cycle — each activation of the THEME control advances gbc → 16bit → dmg → gbc (one control, no new screen).
- Q: How deeply should the Mario blue/brown palette apply to in-screen content? → A (corrected 2026-06-22): Scoped, not a full retheme — the Mario palette colors the **screen background**, the **option/selection screens**, and the **selector arrow/cursor** (for nostalgia and a cheerful look); in-screen text and content stay legible. The **chassis and physical buttons** follow a separate **yellow GameBoy Color** aesthetic, not the Mario palette.
- Q: What should the (previously idle) START and SELECT buttons do, without conflicting with A? → A: Follow Game Boy conventions — d-pad navigates, A confirms, B backs; **START** toggles the Settings menu from any screen, and **SELECT** cycles the theme globally (see FR-015).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play inside a GameBoy Color handheld (Priority: P1)

A player opens the app on their phone and sees the whole experience presented as a physical handheld: a **classic yellow GameBoy Color** body (chassis/background) with tactile-looking physical controls (d-pad, A/B, Select/Start), and a framed screen in the middle. Inside that framed screen, the on-screen UI evokes **Super Mario Bros** for nostalgia — a cheerful sky-blue background with brown accents and a Mario-colored selector arrow — while content stays legible. This handheld skin is what new visitors see by default.

**Why this priority**: This is the headline deliverable for the Novel & Experimental hackathon category — a "full reskin." Without it there is no feature. It is independently demonstrable on its own.

**Independent Test**: Load the app fresh (no stored preferences). The GameBoy Color skin renders by default: the yellow GBC chassis, framed screen, and the four control clusters are visible and correctly positioned, and existing content appears inside the screen frame with the Mario-style background/accents.

**Acceptance Scenarios**:

1. **Given** a first-time visitor with no saved theme, **When** the app loads, **Then** the GameBoy Color skin is shown by default with the console chassis, framed screen, and physical controls visible.
2. **Given** the GameBoy Color skin is active, **When** any existing screen (races, replays, player, leaderboard, etc.) is opened, **Then** that screen renders inside the framed game screen with the cheerful Mario-style background/accents (sky blue + brown, Mario-colored selector) and remains fully readable.
3. **Given** the GameBoy Color skin on a portrait phone, **When** the player views the layout, **Then** all controls are reachable by thumbs and no horizontal scrolling is required.

---

### User Story 2 - Switch back to the previous theme (Priority: P2)

A player who prefers the original look (or needs a lighter/simpler view) can switch from the GameBoy Color skin to the previously existing theme, and their choice is remembered the next time they open the app.

**Why this priority**: The user explicitly requires the old theme to be preserved as a switchable fallback. It protects against regressions and accommodates preference, but the app is still demonstrable without it.

**Independent Test**: With the GameBoy Color skin active, switch to a previous theme; confirm the UI changes immediately, then reload and confirm the chosen theme is still applied with no flash of the wrong theme.

**Acceptance Scenarios**:

1. **Given** the GameBoy Color skin is active, **When** the player switches to a previous theme, **Then** the UI updates immediately without a full page reload.
2. **Given** a player previously selected a non-default theme, **When** they reopen the app, **Then** that theme is applied on load with no visible flash of a different theme first.
3. **Given** any selected theme, **When** the player navigates between screens, **Then** the selected theme stays consistent across all screens.

---

### User Story 3 - Tactile pressed-button feedback (Priority: P3)

When the player presses A, B, any d-pad direction, or Select/Start, the corresponding control shows a visible "pressed" animation (the button visibly depresses/changes state) so the interaction feels like a real handheld.

**Why this priority**: Adds the polish and "feel" that distinguishes the experimental reskin, but the skin and theme switching are usable without it.

**Independent Test**: Activate each control via touch, mouse, and keyboard; confirm each shows a distinct pressed state during activation and returns to idle afterward, while the control's underlying action still fires.

**Acceptance Scenarios**:

1. **Given** the GameBoy Color skin, **When** the player presses A, B, a d-pad direction, Select, or Start, **Then** that control displays a pressed animation distinct from its idle appearance.
2. **Given** a control is pressed, **When** the press is released, **Then** the control returns to its idle state.
3. **Given** any control is pressed, **When** the pressed animation plays, **Then** the control's underlying action still executes without delay or being blocked.

---

### Edge Cases

- **Asset fails to load**: If a control or chassis image is missing or slow, the interface still renders readable, labeled, operable controls (graceful fallback) rather than an empty/broken region.
- **Very small or very large viewports**: The handheld layout scales so the screen stays legible and controls stay reachable on small phones, and does not stretch into an awkward oversized console on large screens.
- **Reduced-motion preference**: Players who request reduced motion still get a clear pressed state (e.g., instant state change) without distracting animation.
- **Rapid repeated presses**: Quickly tapping a control repeatedly does not leave it stuck in the pressed state or drop actions.
- **Theme switch mid-interaction**: Switching themes while a race/replay is on screen preserves the current screen and data, changing only the presentation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a "GameBoy Color" skin that presents the app as a handheld console, composed of a console chassis/background, a framed game screen, and physical control clusters (d-pad, A/B, Select/Start), built from supplied image assets.
- **FR-002**: The GameBoy Color skin MUST be the default presentation for visitors who have no saved theme preference.
- **FR-003**: System MUST retain the previously existing theme(s) as selectable alternatives (none removed).
- **FR-004**: Users MUST be able to switch the active theme by cycling through all three themes in a fixed order (gbc → 16bit → dmg → gbc) — via the Settings THEME control **or** the global SELECT button (see FR-015) — and the selection MUST persist across reloads and sessions.
- **FR-005**: Theme switching MUST apply without a full page reload, and on subsequent loads the saved theme MUST be applied with no flash of a different theme.
- **FR-006**: Under the GameBoy Color skin, the on-screen UI MUST evoke Super Mario Bros for nostalgia: the **screen background** and the **option/selection screens** use a cheerful Mario-style palette (strong sky blue with brown accents), and the **selector arrow/cursor** uses Mario colors. This is a background/accents retheme via theme tokens — in-screen text and content MUST remain legible (see FR-010, SC-005), not a recolor of every content element.
- **FR-007**: The A button, B button, each d-pad direction, the Select button, and the Start button MUST each display a "pressed" state animation when activated, visibly distinct from their idle state, and return to idle on release.
- **FR-008**: Pressed-state feedback MUST NOT delay, block, or suppress the control's underlying action.
- **FR-009**: All existing screens, information, and actions MUST remain reachable and functional under the GameBoy Color skin (no loss of current functionality).
- **FR-010**: The GameBoy Color skin MUST be usable on a mobile portrait screen (primary target): controls reachable by thumbs and screen content legible without horizontal scrolling.
- **FR-011**: Each required image asset MUST have a defined technical specification (intended region, dimensions/aspect, transparency requirements) so assets fit their layout regions; if an asset fails to load, the affected control/region MUST degrade gracefully to a readable, operable state.
- **FR-012**: All interactive controls MUST keep accessible names/labels (A, B, d-pad directions, Select, Start) regardless of the active skin.
- **FR-013**: System MUST respect the user's reduced-motion preference by providing a non-animated but still visible pressed state.
- **FR-014**: The console hardware presentation — the chassis/body and the physical controls (d-pad, A, B, Select, Start) — MUST follow a **yellow GameBoy Color** aesthetic (the classic bright-yellow handheld), visually distinct from the Mario-colored screen.
- **FR-015**: The system buttons MUST follow Game Boy conventions, distinct from A/B so they do not duplicate them: the **d-pad** navigates, **A** confirms, **B** goes back, **START** toggles the Settings menu from any screen (opens it, or closes it when already in Settings), and **SELECT** cycles the active theme globally (see FR-004).

### Key Entities *(include if feature involves data)*

- **Theme / Skin preference**: The user's chosen presentation, persisted across sessions. Now includes the new GameBoy Color skin alongside the existing theme(s); GameBoy Color is the default when unset.
- **Asset inventory (images to be generated)**: Six yellow-GBC hardware images the skin composes (the screen bezel is part of the chassis image, and the screen UI is rendered by the app, not an image):
  - Console chassis / background (overall yellow handheld body, including the recessed screen bezel).
  - D-pad.
  - A button.
  - B button.
  - Select button.
  - Start button.
  Each asset carries technical requirements (region, dimensions/aspect ratio, transparency). **Pressed states are not separate assets** — they are derived from each idle image via CSS. The exact DALL·E generation prompts and pixel specs are in `contracts/asset-manifest.md`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor sees the GameBoy Color skin by default — chassis, framed screen, and all four control clusters visible — within 3 seconds on a mid-tier mobile device over a Fast 3G connection.
- **SC-002**: 100% of screens and actions available before the reskin remain reachable and functional under the GameBoy Color skin.
- **SC-003**: A chosen theme persists across reloads 100% of the time, with zero visible flash of a different theme on load.
- **SC-004**: Every interactive control (A, B, all four d-pad directions, Select, Start) shows pressed feedback within 100 ms of activation, across touch, mouse, and keyboard input.
- **SC-005**: The skin is fully usable on a 360 px-wide portrait viewport with no horizontal scrolling and legible game content.
- **SC-006**: If any single image asset fails to load, the corresponding control/region remains visible, labeled, and operable (no blank or broken regions).

## Assumptions

- **Scope is the visual layer**: This feature reskins and re-themes the *existing* screens, content, and actions. Surfacing additional information/actions that the official game offers but this app currently lacks is explicitly out of scope for this feature and is a potential follow-up.
- **Images are supplied externally**: The DALL·E-generated images are produced by the user from prompts this project provides. This feature integrates the delivered assets; it does not generate images at runtime. Detailed per-image DALL·E prompts and pixel specifications are produced during `/speckit.plan`.
- **GameBoy Color becomes the default** skin; the existing `16bit` and `dmg` themes are retained as alternatives through the existing theme switcher and persisted via the existing preference store.
- **Mobile portrait is the primary target**, consistent with the existing mobile-first console shell.
- **Graceful CSS fallback**: When an image asset is unavailable, controls fall back to a styled, labeled, operable rendering rather than failing.
- **No backend/data changes**: This feature does not change data sources, contracts, or persisted data beyond the existing theme preference.
