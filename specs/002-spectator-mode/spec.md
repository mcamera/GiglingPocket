# Feature Specification: Spectator Mode

**Feature Branch**: `002-spectator-mode`
**Created**: 2026-06-17
**Status**: Draft
**Input**: User description: "Feature 002 — Spectator Mode (read-only, no wallet required)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Discover and Browse Active Races (Priority: P1)

A visitor opens GiglingPocket for the first time. Without any account, wallet, or login, the main screen shows all currently active races. The visitor can see the status of each race (open for joining, in-progress, resolved), how many participants are in each race, and basic race details. They can scroll through the race list to find a race that interests them.

**Why this priority**: This is the entry point of the entire Spectator Mode. Without a working race browser, no other spectator feature is reachable. It validates that the app can fetch and display live data with zero friction.

**Independent Test**: Open the app on a fresh browser session with no wallet extension installed. The race list must appear automatically, show real races with their statuses, and be fully navigable without any prompts to connect a wallet.

**Acceptance Scenarios**:

1. **Given** the app is open on the main screen, **When** races exist on the platform, **Then** the race list displays each race with its status (Open / In Progress / Resolved), participant count, and a way to enter it.
2. **Given** the app is open, **When** there are no active races, **Then** a friendly empty-state message is shown (e.g. "No races right now — check back soon") instead of a blank screen.
3. **Given** the race list is visible, **When** the visitor taps/clicks a race, **Then** the app navigates to that race's detail view.

---

### User Story 2 — Watch a Race Live (Priority: P1)

A visitor enters a race that is currently in progress. The screen shows each competing gigling with their current position and phase in the race. The display updates in real time as the race progresses — no manual refresh needed. When a participant uses a boost or sabotage item against another racer, a clear notification appears on screen immediately. Sound effects play when the race starts, when an item is used, and when the race ends. At the end, the final standings are shown.

**Why this priority**: The live race viewer is the centerpiece of Spectator Mode and the primary differentiator for the hackathon demo. It demonstrates real Gigaverse data flowing into the console experience in real time.

**Independent Test**: Navigate to any in-progress race. Verify the gigling positions update without manual refresh. Wait for an item event (boost/sabotage) and confirm a visible notification appears. Confirm SFX plays on that event. The entire experience must work with no wallet.

**Acceptance Scenarios**:

1. **Given** a visitor enters an in-progress race, **When** the race view loads, **Then** all participating giglings are shown with their current position and race phase, reflecting real data.
2. **Given** the race view is open, **When** the race state advances, **Then** the screen updates within 3 seconds without a manual page refresh.
3. **Given** the race view is open, **When** a participant uses a boost or sabotage item, **Then** a visible notification (e.g. pop-up, animated banner) appears on the console screen identifying the event.
4. **Given** a boost/sabotage notification appears, **When** it is displayed, **Then** a corresponding sound effect plays through the device speaker.
5. **Given** the race reaches its conclusion, **When** all giglings have finished, **Then** the final standings are shown and a race-end sound effect plays.
6. **Given** a visitor enters a race that is already resolved, **When** the race view loads, **Then** the final standings are shown in a static summary view (no live updates needed).
7. **Given** a visitor enters a race with status Open (not yet started), **When** the race view loads, **Then** a "waiting to start" state is shown listing the entered giglings, and it transitions to the live view automatically when the race begins (no re-navigation).

---

### User Story 3 — View Any Address's Gigling Roster (Priority: P2)

A visitor wants to look up the giglings owned by a specific wallet address — perhaps their own, a competitor's, or a well-known player's. They enter or paste a wallet address and see a full list of that address's giglings, including each gigling's name, stats (Start, Speed, Stamina, Finish), rarity, faction, and traits. The roster loads smoothly even when the address owns a large number of giglings.

**Why this priority**: The roster viewer enriches the spectator experience by letting visitors research giglings without needing a wallet. It also supports the demo scenario where the builder shows off his own giglings.

**Independent Test**: Enter a known wallet address that owns multiple giglings. The full roster must load and display correctly. Test with an address owning 50+ giglings to confirm there is no visible performance degradation (no freezing, no blank rows, scroll remains fluid).

**Acceptance Scenarios**:

1. **Given** the visitor navigates to the roster viewer and enters a valid wallet address, **When** the lookup is triggered, **Then** a list of all giglings owned by that address is displayed with name, stats, rarity, faction, and traits for each.
2. **Given** a roster with more than 50 giglings is loaded, **When** the visitor scrolls through the list, **Then** the scroll remains fluid and all entries are accessible without the app freezing or slowing noticeably.
3. **Given** the visitor enters a valid address with no giglings, **When** the lookup completes, **Then** a clear empty-state message is shown (e.g. "No giglings found for this address").
4. **Given** the visitor enters an invalid or malformed address, **When** the lookup is triggered, **Then** a clear error message is shown and no partial or corrupted data is displayed.
5. **Given** a gigling entry in the roster is tapped, **When** the detail view opens, **Then** the full stats and attributes of that gigling are shown.

---

### User Story 4 — Browse the ELO Leaderboard (Priority: P2)

A visitor wants to see which giglings are ranked highest on the ELO leaderboard. They navigate to the leaderboard screen, which shows the top-ranked giglings in order. The visitor can scroll through the rankings and tap any entry to jump directly to that gigling's full stats.

**Why this priority**: The leaderboard gives context and narrative to the race ecosystem — who the star giglings are. It enriches the spectator experience and is a natural discovery path into the roster viewer.

**Independent Test**: Open the leaderboard screen. Confirm ranked giglings are listed in descending ELO order. Tap one entry and confirm it navigates to that gigling's stats view with correct data.

**Acceptance Scenarios**:

1. **Given** the visitor navigates to the leaderboard, **When** the data loads, **Then** giglings are listed in descending ELO rank order with their name, rank position, and ELO score visible.
2. **Given** the leaderboard is displayed, **When** the visitor taps any gigling entry, **Then** they are taken to that gigling's full stats view (the same view used by the Roster Viewer).
3. **Given** the leaderboard data is unavailable or fails to load, **When** the screen opens, **Then** a user-friendly error message is shown and the rest of the app remains usable.

---

### Edge Cases

- What happens when a race transitions from Open → In Progress while the visitor is viewing it? The view should update to the live state without requiring a re-navigation.
- What happens if the realtime connection drops mid-race? The last known state should remain visible; the app should attempt to reconnect and indicate degraded connectivity to the user.
- What happens when a race moves from In Progress → Resolved while being watched? The final results should replace the live view automatically.
- What if a wallet address in the roster viewer is valid but belongs to an address that has never interacted with Gigling Racing? A clear "no giglings" empty state should appear.
- What if the leaderboard contains hundreds of entries? The list must remain scrollable and performant.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST display a list of races on the main screen without requiring any login, wallet connection, or user account.
- **FR-002**: Each race in the list MUST show its current status (Open, In Progress, Resolved), participant count, and a way to enter the race detail view.
- **FR-003**: The race list MUST show a friendly empty-state message when no races are available.
- **FR-004**: The live race viewer MUST display all participating giglings with their current position and race phase, sourced from real platform data.
- **FR-005**: The live race viewer MUST update automatically when the race state changes, without requiring a manual page refresh, within 3 seconds of the change occurring on the platform.
- **FR-006**: The live race viewer MUST display a visible notification when any participant uses a boost or sabotage item, identifying the event.
- **FR-007**: The app MUST play a sound effect when a boost or sabotage item is used during a live race.
- **FR-008**: The app MUST play a sound effect when a race starts and when a race ends.
- **FR-009**: The live race viewer MUST show final standings when a race concludes.
- **FR-010**: The roster viewer MUST display a set of giglings with their full attributes, retrieved with no authentication. Address-based lookup ("show the giglings owned by this address") is the primary path; if no public owned-by-address endpoint exists, the fallback in Assumptions applies — never authentication.
- **FR-011**: Each gigling entry in the roster MUST display its name, Start/Speed/Stamina/Finish stats, rarity, faction, and traits.
- **FR-012**: The roster viewer MUST remain performant (no freezing or blank rows) when displaying rosters with 100 or more giglings.
- **FR-013**: The roster viewer MUST show a clear empty-state when the queried address owns no giglings.
- **FR-014**: The roster viewer MUST show a clear error message when an invalid address is entered.
- **FR-015**: The leaderboard MUST display giglings ranked in descending ELO order, showing each gigling's name, rank position, and ELO score.
- **FR-016**: Tapping any gigling in the leaderboard MUST navigate to that gigling's full stats view.
- **FR-017**: The entire Spectator Mode MUST be accessible with no wallet, no login, and no blockchain transaction.
- **FR-018**: The console visual identity from Feature 001 — chassis, pixel font, D-pad navigation cues — MUST be preserved across all Spectator Mode screens.

### Key Entities

- **Race**: A racing event with a status (Open / In Progress / Resolved / Cancelled), a list of participants (giglings), and a result. A race progresses through phases; the live view tracks its current state.
- **Gigling**: A pet/character owned by a wallet address. Has stats (Start, Speed, Stamina, Finish), a rarity tier, a faction, and one or more traits. Participates in races and earns ELO.
- **Item Event**: An in-race action where a participant uses a boost (self-benefit) or sabotage (targets another racer) item. Triggers a visible notification and SFX in the live viewer.
- **ELO Score**: A numeric ranking that reflects a gigling's competitive performance over time. Used to order the leaderboard.
- **Wallet Address**: A public identifier for a player's on-chain account. Used as a lookup key in the roster viewer; no signature or authentication is required to view it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can open the app, browse races, and enter a live race view in under 30 seconds on a standard mobile connection, with no sign-up or login prompt at any point.
- **SC-002**: Live race updates appear on screen within 3 seconds of the corresponding event occurring on the platform.
- **SC-003**: Item events (boosts/sabotages) produce an on-screen notification and audible sound effect within 3 seconds of the event being broadcast.
- **SC-004**: The roster viewer loads and displays a roster of 100 giglings with no visible freezing or blank-row artifacts; the list is fully scrollable within 5 seconds of the query.
- **SC-005**: All four spectator screens (race list, live race, roster viewer, leaderboard) are reachable and functional with zero wallet interactions across a complete demo session.
- **SC-006**: The console identity (chassis, pixel font, SFX) is present and consistent across all four screens — a reviewer watching the demo video would not notice a visual break from Feature 001.

## Assumptions

- The Gigling Racing platform's public data endpoints remain accessible and return data in a consistent format throughout the hackathon window.
- The giglings owned by an arbitrary wallet address are retrievable via a PUBLIC, no-authentication endpoint. If verification finds the only owned-pet endpoint is auth-gated, the Roster Viewer falls back to one of: (a) deriving giglings from observed race participants, or (b) lookup by gigling id instead of by address — preserving the zero-wallet guarantee (FR-017) at the cost of address-based browsing.
- A race's phase code maps to a watchable "in-progress" state for the live viewer. The exact phase that carries live position/item traffic is confirmed against real data during implementation; the mapping is adjusted if it is not the assumed phase.
- The realtime event stream (GigaSocket) broadcasts item events to public channels that can be subscribed to anonymously — no authentication token is required to receive race updates.
- The number of races visible in the lobby at any given time is manageable for a list view (tens, not thousands); the roster viewer is the screen that must handle large data sets.
- Navigation between the four screens (race list, live race, roster viewer, leaderboard) is handled within the existing console shell from Feature 001 using the D-pad / button metaphor.
- Sound effects from Feature 001's SFX system are reused and extended for the new events (item used, race start, race end); no new audio engine is needed.
- The gigling stats detail view used by both the Roster Viewer and the Leaderboard is a single shared screen, not two separate implementations.
- Spectator Mode does not persist any user data locally between sessions — each session starts fresh.
