# Feature Specification: Animated Race View

**Feature Branch**: `007-animated-race-view`
**Created**: 2026-06-22
**Status**: Draft
**Input**: User description: "Reformular a visualização das corridas: substituir a linha com círculo por uma cena de corrida estilo corrida de cavalos, com Giglings animados correndo, background com raias e efeitos (quente, frio, efeitos de facções) e câmera que avança acompanhando os giglings. Avaliar uso de animação 2D do Gigling ou abordagem 3D com Three.js."

## Overview

Today a live or replayed race is shown as a set of thin horizontal lanes, each with a small colored dot sliding from left to right and a rank label floating above it. It is functional but flat and forgettable. This feature reimagines the race as a **cinematic, horse-race-style scene**: each competitor is an animated **Gigling** (a two-legged, horse-like pet) galloping across a themed track, while a **camera follows the action** instead of showing the whole course at once. The track background reflects the race's environmental and faction conditions, and standout moments (taking the lead, boosts, sabotage, the finish) read clearly and feel dramatic. The goal is a presentation that immediately grabs a hackathon judge's attention while staying faithful to the console's retro pixel-art identity.

**Decided approach** (see Clarifications): the scene uses **2D pixel-art sprites over a multi-layer parallax track** (pseudo-3D depth at 2D cost) in the **art style of a classic Super Mario Bros.-era side-scrolling platformer**, and **fully replaces** the existing line-and-dot lane view for both live races and replays. The parallax background re-themes per course segment to the active **faction** (8 factions), while a full-screen **weather overlay** reflects the per-race climate (`hot` flames/heat / `average` clear / `cold` grey overcast with cold winds and snowflakes). The viewer steers the camera between runners with the D-pad Up/Down, and faction segments grant a visible boost to runners passing through them. The feature is built and verified against the existing **recorded races** before being pointed at live races.

## Clarifications

### Session 2026-06-22

- Q: Should the animated Gigling competitors be rendered as 2D pixel-art sprites or as 3D models (Three.js)? → A: **2D pixel-art sprites over a parallax (pseudo-3D) track.** Faithful to the retro identity, light on performance, legible on the small screen, and feasible in 2 days.
- Q: Does the new animated scene replace the current lane view entirely, or coexist as a selectable mode with the lane view kept as a fallback? → A: **Replace** the current line-and-dot lane view entirely for both live races and replays.
- Q: How should the background react to the course conditions? → A: Two independent drivers. (1) **Climate is per-race** via the existing `raceTemp` value, which has exactly three states — `hot`, `average`, `cold` — and drives a **full-screen weather overlay**: `cold` shows a greyish, overcast atmosphere with cold winds and snowflakes drifting across the whole screen, `hot` adds hot-wind / fire-flame effects, `average` shows clear weather (no overlay). (2) **Faction scenery is per-segment**: the mid/background parallax layers re-theme to the **current course segment's faction** (8 factions, ids 1–8; id 0 = neutral) as runners cross between segments.
- Q: Do factions affect gameplay/visuals beyond scenery? → A: Yes. Each of the 8 factions grants a **boost** to a Gigling while it runs through a segment of that faction; the scene MUST visibly signal that boost on the affected runner.
- Q: How does the viewer choose which runner the camera follows? → A: The D-pad **Up/Down** selects the runner immediately **ahead** / **behind** by track position, and the camera scrolls forward/back to center the newly selected Gigling.
- Q: What art style should the sprites, effects, and backgrounds follow? → A: A **classic side-scrolling platformer look in the spirit of Super Mario Bros.** (8/16-bit pixel art), kept consistent across runners, weather effects, and parallax landscapes, and coherent with the console's retro identity.
- Q: How will the feature be validated before a live race? → A: Development and testing MUST primarily use the existing **recorded races** (`recordings/`, via the playback socket/API client) so the scene can be verified deterministically before pointing at a live race.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Watch Giglings race as animated runners (Priority: P1)

A spectator opens a live or replaying race and, instead of dots on lines, sees their Giglings as animated characters running across a track. The viewport tracks the running pack so the action stays centered and the race feels like it is unfolding, not sitting still. This is the heart of the feature and delivers the "wow" on its own.

**Why this priority**: This is the core transformation requested. Without animated runners and a moving camera, none of the other enhancements have a stage to perform on. It is independently demoable and is the single most attention-grabbing slice.

**Independent Test**: Start a race (live or replay) and confirm each competitor appears as an animated running Gigling whose on-track position reflects its real race progress, and that the visible area follows the runners as they advance rather than showing the full static course.

**Acceptance Scenarios**:

1. **Given** a race in progress, **When** the viewer watches, **Then** each competitor is shown as an animated Gigling whose horizontal position corresponds to its current progress through the course.
2. **Given** runners spread out along the course, **When** the leaders advance, **Then** the visible viewport advances with the action so the most relevant part of the race stays on screen.
3. **Given** a race that has already finished, **When** the viewer opens it, **Then** the same animated presentation plays as a replay and is labeled as a replay.
4. **Given** the viewer has a reduced-motion preference enabled, **When** the race plays, **Then** position updates are still conveyed without motion that would violate that preference.

---

### User Story 2 - Follow standings and find my own Gigling at a glance (Priority: P2)

While the race plays, the viewer needs to know who is winning, what each runner's current rank is, and—if they are a player—where their own Gigling is. This competitive readability must survive the move to a busier, scrolling scene.

**Why this priority**: A beautiful scene that hides who is winning fails the core purpose of watching a race. This layer makes the spectacle legible. It builds on P1 but can be tested independently by checking overlays/labels.

**Independent Test**: During a race, confirm the current leader is visually distinguished, each runner's rank is discoverable, and the viewing player's own Gigling is clearly marked even when it is not in view of the camera.

**Acceptance Scenarios**:

1. **Given** a race in progress, **When** ranks change, **Then** the leader is visually distinguished from the rest and each runner's current rank is discoverable.
2. **Given** a player is watching a race their Gigling is in, **When** their Gigling is off the visible camera area, **Then** the viewer can still tell where their Gigling stands (e.g., position indicator or off-screen marker).
3. **Given** the race finishes, **When** results settle, **Then** the final order is clearly presented.

---

### User Story 3 - Themed track, climate, and faction boosts (Priority: P3)

The scene communicates the race's conditions: the per-race climate (`hot` / `average` / `cold`) is reflected by a full-screen weather effect, the parallax landscape re-themes to the faction of the current segment as runners advance, and a Gigling passing through a segment of one of the 8 factions shows a visible boost. Momentary events (boost/sabotage) also produce a time-aligned reaction. This deepens immersion and ties the visuals to real race data already available.

**Why this priority**: This is the immersion and storytelling layer. It significantly raises polish and judge appeal but the feature is still viable and impressive without it. It depends on P1 being in place.

**Independent Test**: Replay a recorded race whose course includes multiple faction segments, with a known `raceTemp`; confirm the weather overlay matches the climate, the landscape re-themes per faction segment, and runners show a visible boost while crossing faction segments.

**Acceptance Scenarios**:

1. **Given** a course composed of multiple faction segments, **When** runners pass through a segment, **Then** the parallax landscape reflects that faction's identity.
2. **Given** a race with `raceTemp` = `cold`, **When** it plays, **Then** a greyish overcast atmosphere with cold winds and drifting snowflakes covers the whole screen; **Given** `raceTemp` = `hot`, **Then** hot-wind / fire-flame effects are shown; **Given** `average`, **Then** clear weather (no overlay) is shown.
3. **Given** a Gigling crossing a faction segment, **When** the boost applies, **Then** that Gigling shows a distinct boost indication; the same applies to boost/sabotage events from the event feed, time-aligned.

---

### User Story 4 - Steer the camera between runners with the D-pad (Priority: P2)

The viewer presses D-pad **Up** to follow the runner immediately ahead and **Down** to follow the one immediately behind (by track position). The camera scrolls forward or back to center the selected Gigling, letting the viewer inspect any part of the field rather than only the leaders.

**Why this priority**: On a small screen with a spread-out field, giving the viewer control over who to watch is what makes the scrolling scene usable and engaging, and is essential for a player to track their own Gigling mid-pack. It builds on P1 but is independently testable via D-pad input.

**Independent Test**: During a race, press Up/Down and confirm the selection moves to the next/previous runner by track position and the camera recenters on that runner; confirm behavior at the front and back of the field.

**Acceptance Scenarios**:

1. **Given** a runner is selected/centered, **When** the viewer presses Up, **Then** selection moves to the runner immediately ahead and the camera scrolls forward to center it.
2. **Given** a runner is selected/centered, **When** the viewer presses Down, **Then** selection moves to the runner immediately behind and the camera scrolls back to center it.
3. **Given** the front-most (or back-most) runner is selected, **When** the viewer presses Up (or Down) past the end, **Then** the system handles the boundary gracefully (no jump out of the field).

---

### Edge Cases

- **Variable field size (2–8 runners)**: The number of lanes/runners varies from 2 to 8 per race. The layout and camera must adapt so a small field (2–3) does not look empty and a full field (8) stays legible on the small console screen, without dropping the player's own Gigling from awareness.
- **Pre-race / waiting**: Before the race starts there is no motion data; the scene must present a sensible "at the gate / waiting to start" state.
- **Photo finish / near-simultaneous finishes**: Closely spaced finishers must still be distinguishable.
- **Stragglers**: When the leader finishes far ahead, runners still far back must be handled gracefully (kept in awareness without stalling the conclusion).
- **Reduced motion / accessibility**: Respect the platform reduced-motion preference; convey progress without disallowed motion.
- **Low-end devices**: The scene must degrade gracefully (lower richness) rather than stutter badly on weaker mobile hardware in the installed PWA.
- **Theme switching**: The console supports multiple skins/themes; the scene must remain coherent across the active theme.
- **Missing assets/colors**: When a Gigling lacks a color or art association, a clear default representation is used.
- **Average climate**: When `raceTemp` is `average` (or `null`/unknown in pre-race), no weather overlay is applied.
- **Neutral segment**: When a segment's faction id is 0 (no faction), a neutral landscape theme is used and no faction boost is implied.
- **Selection boundaries**: Pressing Up on the front-most runner (or Down on the back-most) must not scroll out of the field; it stays on the boundary runner (or wraps, per a single defined rule).
- **Selected runner finishes**: If the viewer-selected runner finishes while others race on, the camera focus must resolve sensibly (e.g., hold or revert to live action).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST present each race competitor as an animated 2D pixel-art Gigling character (running animation), rendered over a multi-layer parallax track, fully replacing the previous line-and-dot lane representation for both live races and replays.
- **FR-001a**: All visual assets (Gigling sprites, weather effects, parallax landscapes, UI overlays) MUST follow a consistent **Super Mario Bros.-style 8/16-bit side-scrolling platformer** art direction, coherent with the console's retro identity.
- **FR-002**: Each competitor's on-track position MUST correspond to its real race progress for both live and replayed races, staying time-aligned with the underlying race timeline.
- **FR-003**: The viewport MUST follow the race action (advancing with the runners) rather than displaying the entire course statically. By default it follows the leading action; the viewer may override the focus via runner selection (FR-016).
- **FR-004**: The system MUST visually distinguish the current leader and make each competitor's current rank discoverable while the race plays.
- **FR-005**: When the viewing user is a player in the race, the system MUST clearly mark their own Gigling and keep its standing discoverable even when it is outside the visible camera area.
- **FR-006**: The mid/background parallax layers MUST re-theme to the **current course segment's faction** (8 factions, ids 1–8; id 0 = neutral), transitioning as the focused runner moves between segments.
- **FR-007**: The scene MUST apply a **full-screen weather overlay** driven by the per-race climate value (`raceTemp`): **cold** → greyish overcast atmosphere with cold winds and drifting snowflakes across the whole screen; **hot** → hot-wind / fire-flame effects; **average** → clear (no overlay).
- **FR-007a**: A Gigling MUST show a distinct, visible **boost indication** while it is running through a faction segment that grants it a boost, consistent with the runner's boosted state in the race data.
- **FR-008**: Boost and sabotage events MUST trigger a distinct, time-aligned visual reaction on the affected Gigling.
- **FR-009**: The system MUST present a coherent pre-race ("waiting to start") state and a clear final-results state at the end of the run.
- **FR-010**: Replayed (already-resolved) races MUST use the same animated presentation and be clearly labeled as replays.
- **FR-011**: The presentation MUST remain legible on the small console screen across the full range of field sizes — a race may have **between 2 and 8 runners/lanes** — without losing awareness of the player's own Gigling. Layout, lane spacing, and camera framing MUST adapt to the actual number of runners (e.g., a 2-runner race should not look sparse, an 8-runner race should not look cramped).
- **FR-012**: The view MUST respect the platform's reduced-motion preference, conveying race progress without motion that violates it.
- **FR-013**: The view MUST remain visually coherent across the console's available themes/skins.
- **FR-014**: The presentation MUST degrade gracefully on lower-capability devices, preferring reduced visual richness over severe stutter.
- **FR-015**: The animated view MUST reuse the existing live-race and replay data (per-competitor progress, rank, speed/boost state, faction segments, course length, per-race `raceTemp`, event feed) without requiring new backend services.
- **FR-016**: The D-pad **Up** MUST move the camera focus/selection to the runner immediately **ahead** by track position, and **Down** to the runner immediately **behind**, scrolling the camera to center the newly selected Gigling. Boundaries at the front/back of the field MUST be handled gracefully.
- **FR-017**: The feature MUST be developable and testable against the existing **recorded races** (deterministic playback) prior to validation against a live race.

### Key Entities *(include if data involves)*

- **Race Scene**: The overall animated presentation of one race run; tracks elapsed timeline, current camera focus, and overall state (waiting, running, finished, replay).
- **Runner (animated competitor)**: A visual representation of one race participant, derived from existing participant data (identity, lane/slot order, current progress, rank, boost/speed state, color/identity, finished flag, and whether it is the viewing player's own Gigling).
- **Camera/Viewport focus**: The portion of the course currently shown, the currently selected runner it centers on, and the rule by which it advances (auto-follow leaders by default, or follow the viewer-selected runner).
- **Track segment / zone**: A stretch of the course with an associated faction (id 0–8) that drives the parallax landscape theme and any faction boost, derived from existing course segment data.
- **Climate (`raceTemp`)**: A single per-race condition with three states — `hot`, `average`, `cold` — that drives the full-screen weather overlay.
- **Parallax background**: The set of layered background planes (e.g., far scenery, mid stands, near track edge) that scroll at different rates to create depth and re-theme per current faction segment, plus the full-screen weather overlay (grey overcast + cold winds + snowflakes for cold, hot-wind/flames for hot, clear for average), all in Super Mario Bros.-style pixel art.
- **Recorded race fixture**: A captured race used for deterministic playback during development and testing before live validation.
- **Race event**: A momentary occurrence (boost, sabotage) tied to a specific runner and time, driving a visual reaction.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time viewer can identify the current leader within 3 seconds of looking at an in-progress race.
- **SC-002**: A player watching a race they are in can locate their own Gigling's standing within 3 seconds at any point during the run.
- **SC-003**: The animated race plays back smoothly (no perceptible stutter) on a current mid-range mobile device for a full-field race.
- **SC-004**: The on-track position of every runner matches its underlying race progress within a small, imperceptible tolerance, and the final order shown matches the real result 100% of the time.
- **SC-005**: In informal judging/viewer feedback, the new presentation is rated clearly more engaging than the previous line-and-dot view by a strong majority.
- **SC-006**: Faction and environmental conditions along the course are correctly reflected in the scene for 100% of segments present in the race data.
- **SC-007**: The feature is demonstrable end-to-end (replay from recorded races, then live) within the 2-day implementation window targeted for the hackathon.
- **SC-008**: Pressing D-pad Up/Down reliably moves the focus to the adjacent runner by track position and recenters the camera in under 1 second, with correct behavior at the field boundaries.
- **SC-009**: The weather overlay correctly matches the race's `raceTemp` (snow+cold-wind/cold, flames/hot, clear/average) for 100% of tested recorded races.

## Assumptions

- The console's retro pixel-art identity is to be preserved; the new scene should feel like a classic Super Mario Bros.-style side-scrolling platformer rather than a departure from the established look.
- The existing live-race and replay data pipeline (per-tick progress, rank, speed multiplier, faction segments, course length, per-race `raceTemp`, and the event feed) is sufficient to drive the scene; no new backend or data source is required.
- Climate is a single value per race (`raceTemp` ∈ {`hot`, `average`, `cold`}, occasionally `null` before start); it is not per-segment.
- A race fields between 2 and 8 runners (variable per race); the scene adapts to the actual count rather than assuming a fixed 8.
- Faction boosts are reflected in existing per-runner speed/boost state as runners cross faction segments; the scene visualizes that state rather than recomputing race logic.
- Gigling sprites and background art will be produced as static pixel-art assets (e.g., generated via an image tool, see asset prompts), not generated at runtime.
- The view is read-only spectating/replay; it does not change how races are joined, simulated, or resolved.
- "Environmental effects (hot/cold)" map to conditions that can be derived from or associated with existing course/segment data; if not directly present, they are represented as a thematic treatment of the relevant segments rather than a new data requirement.
- The small console screen is the primary target; the scene is designed for that viewport first, with graceful behavior on larger/smaller displays.
- The 2-day timeline implies favoring an approach that is both high-impact and feasible within that window (informs Question 1).

## Dependencies

- Existing race animation/replay state and event feed used by the current live-race and replay screens.
- Existing faction identity (8 factions, names/colors) and course-segment data; per-race `raceTemp` climate value.
- Existing theme/skin system and reduced-motion handling.
- Existing recorded-race fixtures and playback socket/API client for deterministic development and testing.
- Existing D-pad input/intent routing (Up/Down) for runner selection.
- Static pixel-art assets for Gigling sprites, faction landscapes, and weather effects (see `assets-prompts.md`).
