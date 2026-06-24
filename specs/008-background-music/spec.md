# Feature Specification: Background Music

**Feature Branch**: `008-background-music`  
**Created**: 2026-06-24  
**Status**: Draft  
**Input**: User description: "Add background music to the game. A menu track plays while navigating the game's menus (public/music/menu.mp3), a race track plays only during races — both replays and live racing (public/music/race.mp3), and a final-standings track plays when a race or replay ends, after the final standings screen loads (public/music/final-standings.mp3). Analyze the mp3 files for compression without losing much audio fidelity, to reduce menu.mp3 and race.mp3 which are both over 1MB. Add an option in the SETTINGS menu to mute music only, SFX only, or mute all. When a race ends and the player returns to the game menu, the menu music resumes. Tracks must loop continuously."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Contextual background music that follows game state (Priority: P1)

As a player, I hear a continuously looping background track that matches what I am doing: a calm menu track while browsing menus, an energetic race track while watching a live race or a replay, and a celebratory track on the final standings screen. When I leave a race and return to a menu, the menu track resumes automatically. This makes the handheld-console experience feel alive and immersive.

**Why this priority**: This is the core of the feature — the music itself and its automatic context switching. Without it, nothing else (mute controls, compression) has anything to act on. It delivers a complete, demonstrable experience on its own.

**Independent Test**: Launch the game, navigate menus (hear menu track looping), start a live race or open a replay (race track takes over), let it finish so the final standings screen loads (final-standings track plays), then return to the menu (menu track resumes). Each transition is observable by ear.

**Acceptance Scenarios**:

1. **Given** the game has been started and audio is unlocked, **When** the player is on any menu screen, **Then** the menu track plays and loops continuously without a gap at the loop point.
2. **Given** the player starts a live race or opens a replay, **When** the race view becomes active, **Then** the menu track stops and the race track starts and loops continuously for the duration of the race.
3. **Given** a race or replay finishes and the final standings screen loads, **When** the standings are displayed, **Then** the final-standings track plays.
4. **Given** the final standings screen is showing, **When** the player returns to the game menu, **Then** the final-standings/race track stops and the menu track resumes looping.
5. **Given** a track is already playing for the current context, **When** the player navigates between screens within that same context (e.g. menu-to-menu), **Then** the same track keeps playing uninterrupted (no restart).

---

### User Story 2 - Independent mute controls for music and SFX (Priority: P2)

As a player, I can open SETTINGS and choose to mute only the background music, only the sound effects, or both — so I can keep the game's button blips while silencing music, or play in total silence, according to my preference. My choice is remembered across sessions.

**Why this priority**: Player control over audio is important for comfort and accessibility, but the music must exist first. This extends the existing single MUTE control into separate music and SFX controls.

**Independent Test**: Open SETTINGS, toggle the music mute and verify music goes silent while SFX (navigation blips) still play; toggle SFX mute and verify the reverse; enable both for full silence. Reload the game and confirm the choices persist.

**Acceptance Scenarios**:

1. **Given** the player is in SETTINGS, **When** they mute music only, **Then** all background tracks become silent while sound effects continue to play.
2. **Given** the player is in SETTINGS, **When** they mute SFX only, **Then** all sound effects become silent while the current background track continues to play.
3. **Given** the player is in SETTINGS, **When** they mute all, **Then** both music and sound effects are silent.
4. **Given** music is muted, **When** the game context changes (e.g. menu → race), **Then** no music plays, but the would-be track resumes silently so that unmuting later plays the correct contextual track.
5. **Given** the player has set any mute combination, **When** they close and reopen the game, **Then** the same mute settings are restored.

---

### User Story 3 - Reduced audio download size (Priority: P3)

As a player on a constrained connection (the game is a PWA/handheld web experience), the music files load quickly and do not bloat the initial experience, because the larger tracks have been compressed to a smaller size while still sounding good.

**Why this priority**: A quality/performance optimization. The feature works without it, but oversized assets hurt load time and the PWA cache footprint. The two largest tracks (menu, race) currently exceed 1MB each.

**Independent Test**: Compare the byte size of the shipped menu and race tracks against the 1MB threshold and listen for noticeable fidelity loss versus the originals.

**Acceptance Scenarios**:

1. **Given** the original menu and race tracks each exceed 1MB, **When** the optimized versions are produced, **Then** each shipped file is under 1MB.
2. **Given** the optimized tracks, **When** a player listens during normal gameplay, **Then** there is no obvious degradation in perceived audio quality compared to the originals.

---

### Edge Cases

- **Autoplay restriction**: Browsers block audio before a user gesture. Music must not attempt to play until audio has been unlocked by a user interaction (reusing the existing unlock that already gates SFX). Before unlock, the game is silent and never throws.
- **Missing audio file**: If a track file fails to load, the game must continue normally (silent for that track) without errors or blocking gameplay.
- **Rapid context switching**: Quickly entering and leaving a race must not stack overlapping tracks or leave two tracks playing at once — only one music track is audible at any time.
- **Loop seam**: Each track must loop without an audible gap, click, or restart artifact.
- **Tab/visibility change**: Behavior when the browser tab is backgrounded follows standard browser media handling; the game does not need custom pause logic for v1 (documented assumption).
- **Returning to menu from anywhere**: Any exit back to a menu context (leaving a race, leaving final standings, spectator LEAVE RACE) resumes the menu track.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST play a dedicated menu background track while the player is in any menu/navigation context.
- **FR-002**: The system MUST play a dedicated race background track while a live race or a replay is actively being viewed, replacing the menu track.
- **FR-003**: The system MUST play a dedicated final-standings background track when a race or replay ends and the final standings screen has loaded.
- **FR-004**: The system MUST resume the menu track automatically whenever the player returns to a menu context from a race or final standings.
- **FR-005**: Each background track MUST loop continuously while its context is active, with no audible gap at the loop seam.
- **FR-006**: At most one background track MUST be audible at any given time; switching contexts MUST stop the previous track before/as the next begins.
- **FR-007**: Background music MUST NOT start until audio has been unlocked by a user gesture, and MUST never throw or block gameplay if a track file is missing or fails to load.
- **FR-008**: The SETTINGS menu MUST let the player mute background music independently of sound effects.
- **FR-009**: The SETTINGS menu MUST let the player mute sound effects independently of background music (preserving the existing SFX mute behavior).
- **FR-010**: The SETTINGS menu MUST allow the combination that mutes everything (music + SFX).
- **FR-011**: Music and SFX mute preferences MUST persist across sessions using the existing preference storage.
- **FR-012**: When music is muted, the system MUST still track the correct contextual track so that unmuting plays the track appropriate to the current context.
- **FR-013**: The shipped menu and race tracks MUST each be under 1MB, achieved by compression that preserves acceptable perceived audio quality.
- **FR-014**: Muting/unmuting and context transitions MUST take effect without requiring a page reload.

### Key Entities *(include if feature involves data)*

- **Music Track**: A looping audio asset tied to a game context. Attributes: context (menu / race / final-standings), source file, loop = always on. Only one is active at a time.
- **Audio Preferences**: Extension of the existing stored sound preferences. Currently a single `muted` flag plus `volume`; this feature separates mute into a music-mute state and an SFX-mute state (the existing flag governs SFX), retaining the shared volume. Persisted in the existing local preference store.
- **Playback Context**: The current game state that determines which track should play — derived from whether the player is in a menu, an active race/replay, or the final standings screen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a full play session (menu → race/replay → final standings → menu), the correct track plays in 100% of the four context transitions, with no overlapping tracks.
- **SC-002**: Each background track loops indefinitely with no perceptible gap; a track left playing for 5+ minutes never falls silent on its own.
- **SC-003**: From the SETTINGS menu, a player can reach any of the three mute states (music only, SFX only, all) and the audible result matches within 1 second of the change.
- **SC-004**: Mute and volume preferences are correctly restored after a full game restart in 100% of cases.
- **SC-005**: The shipped menu track and race track are each under 1MB (originals are ~1.69MB and ~1.07MB respectively), with no obvious fidelity loss reported in listening checks.
- **SC-006**: No background music plays before the first user gesture, and a missing/failed track never produces a user-visible error or blocks gameplay.

## Assumptions

- **Mute model**: The three requested states ("music only", "SFX only", "all") are implemented as two independent toggles — MUSIC and SFX — whose combinations naturally cover all three cases. The existing single MUTE control (which governs SFX) becomes the SFX toggle, and a new MUSIC toggle is added. This is preferred over a single tri-state control for clarity.
- **Volume**: The existing single volume slider continues to act as a shared master volume for both music and SFX. Separate per-channel volume sliders are out of scope for v1.
- **Compression target**: Re-encoding the menu and race tracks at roughly 96 kbps brings both under 1MB (menu ≈ 0.9MB, race ≈ 0.5MB) while remaining acceptable for game background music. The final-standings track (~0.36MB) is already small and may be left as-is. Exact encoding parameters are an implementation detail to be confirmed during planning; the binding requirement is "under 1MB with acceptable fidelity."
- **Autoplay/unlock**: Music reuses the existing audio-unlock gesture that already gates SFX; no separate unlock flow is introduced.
- **Background tab**: Standard browser behavior for backgrounded tabs is acceptable; no custom pause-on-hidden logic is required for v1.
- **Asset locations**: The three source tracks already exist at `public/music/menu.mp3`, `public/music/race.mp3`, and `public/music/final-standings.mp3`.
- **Scope**: Spectator-mode race viewing is treated as a "race" context for music purposes; leaving a spectated race returns to the menu track.
