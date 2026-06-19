# Feature Specification: Player Mode (wallet + write actions)

**Feature Branch**: `003-player-mode`  
**Created**: 2026-06-18  
**Status**: Draft  
**Input**: User description: "Feature 003 — Player Mode (wallet + write actions). A player opens GiglingPocket, connects their Abstract wallet, and can interact with Gigling Racing as a participant — not just a spectator. My Giglings, Join a Race, Claim Reward. Wallet via Abstract Global Wallet SDK; JWT auth and createRace out of scope; only joinRace and claimReward in scope. Spectator mode must remain fully accessible without a wallet."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Connect wallet and view My Giglings (Priority: P1)

A returning Gigling Racing player picks up the handheld, connects their Abstract wallet, and sees their own roster of giglings with full stats and clear eligibility status — so they know which of their giglings can race right now.

**Why this priority**: Wallet connection and ownership context is the foundation for every other player action. Without it there is no participant identity, and the "My Giglings" view is the first proof that the player is recognized as themselves. It is independently valuable even before joining or claiming, because players want to inspect their roster.

**Independent Test**: Connect a wallet that owns giglings, open the Player menu, and confirm the roster renders each owned gigling with Start/Speed/Stamina/Finish, rarity, faction, ELO, and an eligibility indicator (eligible vs. locked / on cooldown / already in a race). Disconnecting returns the player to the wallet-less state without breaking Spectator mode.

**Acceptance Scenarios**:

1. **Given** no wallet connected, **When** the player opens the Player menu and chooses to connect, **Then** the Abstract wallet connection flow starts and, on success, the player's address is shown as connected.
2. **Given** a connected wallet that owns one or more giglings, **When** the player opens "My Giglings", **Then** each owned gigling is listed with Start, Speed, Stamina, Finish, rarity, faction, ELO, and an eligibility status.
3. **Given** a connected wallet that owns no giglings, **When** the player opens "My Giglings", **Then** an empty-state message explains the player has no giglings and Spectator mode remains available.
4. **Given** a connected wallet, **When** the player disconnects, **Then** the app returns to the wallet-less state and Spectator mode remains fully usable.

---

### User Story 2 - Join an open race (Priority: P2)

From the existing race list, the player selects an open race and enters it with one of their eligible giglings, sees the exact entry fee and projected payout before confirming, approves the on-chain transaction, and is taken straight to the live race viewer.

**Why this priority**: Joining a race is the core participant action and the primary reason a player connects a wallet. It depends on US1 (knowing which giglings are eligible) but delivers the headline value of Player Mode.

**Independent Test**: With a connected wallet that has at least one eligible gigling and sufficient funds, open an open race, pick an eligible gigling, confirm the displayed entry fee and projected payout, approve the transaction, and verify the app navigates to the live race viewer for that race after the join succeeds.

**Acceptance Scenarios**:

1. **Given** a connected wallet with at least one eligible gigling, **When** the player selects an open race, **Then** the join screen shows only eligible giglings as selectable and displays the exact entry fee and a projected payout.
2. **Given** the join screen, **When** the player selects an eligible gigling and confirms, **Then** a join transaction is submitted on the Abstract network (chainId 2741) using the fetched entry fee.
3. **Given** a submitted join transaction, **When** the transaction confirms successfully, **Then** the player is taken directly to the live race viewer for that race.
4. **Given** a race that is full, already started, or otherwise not open, **When** the player views it, **Then** the join action is disabled with a reason shown.
5. **Given** a player who selects a gigling that became ineligible since the roster loaded, **When** they attempt to confirm, **Then** the app re-validates eligibility and blocks the join with an explanatory message.
6. **Given** a submitted join transaction, **When** the transaction is rejected or fails, **Then** the player sees a clear failure message and remains able to retry, with no gigling committed.

---

### User Story 3 - Claim pending rewards (Priority: P3)

After races resolve, the player is alerted by a badge on the Player menu that winnings are waiting, reviews the list of pending claims, and claims each reward with a single tap.

**Why this priority**: Claiming closes the reward loop and reinforces ongoing engagement, but it only matters after a player has joined and won races. It is the lowest of the three priorities while still being a complete, demonstrable slice.

**Independent Test**: With a connected wallet that has at least one unclaimed reward, confirm a notification badge appears on the Player menu entry, open the pending claims list, claim one reward, approve the transaction, and verify the claimed item is removed from the list and the badge count decreases.

**Acceptance Scenarios**:

1. **Given** a connected wallet with one or more unclaimed rewards, **When** the player is anywhere in the app, **Then** a notification badge appears on the Player menu entry indicating pending claims exist.
2. **Given** pending claims exist, **When** the player opens the claims view, **Then** each pending reward is listed with enough detail to identify which race/gigling it came from.
3. **Given** the claims view, **When** the player taps claim on a reward and approves the transaction, **Then** the reward is claimed on-chain and, on success, removed from the pending list and the badge count decreases.
4. **Given** no unclaimed rewards, **When** the player opens the Player menu, **Then** no badge is shown and the claims view shows an empty state.
5. **Given** a claim transaction that fails or is rejected, **When** the player retries, **Then** the reward remains in the pending list and a clear failure message is shown.

---

### Edge Cases

- **Wrong network**: Wallet connected but on a chain other than Abstract (chainId 2741) — the app must prompt the player to switch networks before any write action.
- **Insufficient funds**: Player lacks the balance to cover the entry fee — the join confirm action is blocked with a clear message before submitting.
- **Stale eligibility**: A gigling shown as eligible becomes locked, on cooldown, or enters another race between roster load and join confirmation — re-validation must catch this.
- **Race fills before confirm**: The selected open race reaches capacity or starts while the player is on the join screen — the join is blocked with a reason.
- **Connection interruption**: Wallet disconnects or the session expires mid-flow — the app returns to a safe state and Spectator mode stays accessible.
- **Pending transaction**: A join or claim is still confirming when the player navigates away — status must remain discoverable and not be silently lost.
- **Spectator-only visitor**: A user with no wallet must be able to use every Spectator feature exactly as in F002, with Player actions clearly gated behind connection.
- **Fee fetch failure**: The exact entry fee cannot be fetched — the join is blocked rather than guessing a fee.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST allow a player to connect an Abstract wallet using the Abstract Global Wallet SDK and MUST display the connected state (e.g., address) once connected.
- **FR-002**: The app MUST allow a connected player to disconnect their wallet and return to the wallet-less state.
- **FR-003**: Spectator mode MUST remain fully accessible and functional without any wallet connected; Player-only actions MUST be gated behind wallet connection.
- **FR-004**: When a wallet is connected, the app MUST present a "My Giglings" view listing every gigling owned by the connected address.
- **FR-005**: Each owned gigling MUST display Start, Speed, Stamina, Finish, rarity, faction, and ELO.
- **FR-006**: Each owned gigling MUST display an eligibility status indicating whether it can currently race, distinguishing eligible from not-eligible reasons (locked, on cooldown, or already in a race).
- **FR-007**: The app MUST let the player select an open race from the existing race list and initiate a join with one eligible gigling.
- **FR-008**: Before submitting a join, the app MUST fetch and display the exact entry fee via getRaceJoinFee and MUST display a projected payout.
- **FR-009**: The app MUST restrict join selection to giglings that are eligible to race and MUST re-validate eligibility immediately before submitting the join transaction.
- **FR-010**: The app MUST submit the join as a transaction on the Abstract network (chainId 2741) using the fetched entry fee.
- **FR-011**: If the connected wallet is on a different network, the app MUST prompt the player to switch to Abstract (chainId 2741) before submitting any write action.
- **FR-012**: On a successful join, the app MUST navigate the player directly to the live race viewer for the joined race.
- **FR-013**: The app MUST display a clear, recoverable error if a join transaction is rejected or fails, leaving the player able to retry, with no gigling committed.
- **FR-014**: The app MUST detect unclaimed rewards across all of the connected player's giglings and MUST show a notification badge on the Player menu entry when one or more pending claims exist.
- **FR-015**: The app MUST present a pending-claims view listing each unclaimed reward with enough detail to identify its source race/gigling.
- **FR-016**: The app MUST let the player claim each reward via claimReward with a single tap, submitting the claim on the Abstract network (chainId 2741).
- **FR-017**: On a successful claim, the reward MUST be removed from the pending list and the badge count MUST decrease accordingly.
- **FR-018**: The app MUST display a clear, recoverable error if a claim transaction is rejected or fails, leaving the reward in the pending list.
- **FR-019**: The Player experience MUST preserve the F001/F002 16-bit handheld identity: chassis frame, pixel font, D-pad navigation, and sound effects on interactions.
- **FR-020**: The app MUST block join when the entry fee cannot be fetched, when funds are insufficient, or when the race is no longer open, each with an explanatory message rather than proceeding.
- **FR-021**: JWT-authenticated write endpoints (e.g., use-item) and the createRace host flow MUST be out of scope; only joinRace and claimReward write actions are supported.

### Key Entities *(include if feature involves data)*

- **Player Wallet Session**: The connected Abstract wallet context — address, connection state, and active network — that authorizes write actions.
- **Owned Gigling**: A gigling belonging to the connected address, with stats (Start, Speed, Stamina, Finish), rarity, faction, ELO, and current eligibility status (eligible / locked / on cooldown / in a race).
- **Joinable Race**: An open race from the existing race list, with its entry fee and projected payout, that an eligible gigling can be entered into.
- **Pending Claim**: An unclaimed reward tied to a resolved race and a specific owned gigling, surfaced in the badge count and claims list until claimed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player can go from app open to a connected wallet with their roster visible in under 30 seconds (excluding external wallet-provider delays).
- **SC-002**: 100% of giglings shown in "My Giglings" display all required stats (Start, Speed, Stamina, Finish, rarity, faction, ELO) and an eligibility status.
- **SC-003**: Before any join, the player always sees the exact entry fee and a projected payout; the join is never submitted with a fee that was not fetched and displayed.
- **SC-004**: A player can complete a join — from selecting a race to landing on the live race viewer — in under 60 seconds of in-app interaction (excluding on-chain confirmation time).
- **SC-005**: When unclaimed rewards exist, the badge appears for 100% of those cases, and claiming a reward removes it from the list and updates the badge in every successful claim.
- **SC-006**: 0 ineligible giglings can be submitted to a join; every blocked attempt shows a reason.
- **SC-007**: A user with no wallet retains access to 100% of Spectator mode features available in F002.

## Assumptions

- The existing F002 Spectator race list and live race viewer are reused as the entry point for joining and the destination after a successful join.
- "Projected payout" is derived from race/pool data already available (e.g., entry fee × participants minus any protocol cut) and is presented as an estimate, not a guarantee.
- Eligibility (locked / cooldown / already-in-race) is determined from gigling and race data exposed by the existing Gigverse read boundaries; no new backend is introduced.
- Unclaimed-reward detection reads on-chain/REST state for the connected address's giglings; the badge refreshes when the player is active rather than via push.
- Write actions (joinRace, claimReward) require only wallet transaction signing on Abstract (chainId 2741); no JWT/session token is needed for these two actions.
- The app remains read-only/no-backend aside from wallet-signed write transactions; no private keys or wallet secrets are stored by the app.
- Standard wallet-provider UX (network switch prompts, transaction approval dialogs) is provided by the Abstract Global Wallet SDK and surfaced to the player.
