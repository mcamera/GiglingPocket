---
description: "Task list for Feature 003 — Player Mode (wallet + write actions)"
---

# Tasks: Player Mode (wallet + write actions)

**Input**: Design documents from `/specs/003-player-mode/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Included for non-UI critical logic only (eligibility, payout, claim aggregation,
chain-client request shaping) per the constitution's Development Standards. UI screens are not
required to have tests.

**Organization**: Tasks are grouped by user story (US1 → US2 → US3) so each is independently
implementable and testable. Commit at the end of each phase (co-author: Sonnet 4.6).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3 maps to spec.md user stories

## Path Conventions

Single Next.js app. Boundaries in `src/lib/`, hooks in `src/hooks/`, screens in
`src/components/console/screens/`, tests in `tests/unit/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies and static chain configuration shared by all stories.

- [X] T001 Install Abstract wallet + chain deps: `npm i @abstract-foundation/agw-react @abstract-foundation/agw-client wagmi viem @tanstack/react-query`
- [X] T002 [P] Create `src/lib/chain/constants.ts` with `PET_RACING_ADDRESS = 0x16e0B3D6394CE7597D34b73f5E5Fb165fD74394E`, `ABSTRACT_CHAIN_ID = 2741`
- [X] T003 [P] Create `src/lib/chain/abi.ts` with the verified `PetRacingSystem` ABI subset (`getRaceJoinFee`, `joinRace`, `claimReward`, claimable read) — confirm signatures against the deployed contract
- [X] T004 [P] Add player `ScreenId`s (`player-menu`, `my-giglings`, `join-race`, `claims`) to `src/lib/nav/intents.ts`

**Checkpoint**: Deps installed; chain constants/ABI and nav ids exist. Commit `chore(003): setup`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Wallet + chain boundaries, provider wiring, and the Player menu entry point that ALL
user stories depend on. ⚠️ No user story can begin until this phase is complete.

- [X] T005 Define `PetRacingClient` interface in `src/lib/chain/PetRacingClient.ts` per contracts/chain-client.md (`getRaceJoinFee`, `listClaimable`, `joinRace`, `claimReward`, `waitForReceipt`)
- [X] T006 [P] Implement `FakePetRacingClient` in `src/lib/chain/FakePetRacingClient.ts` (scriptable fees/claimable/tx results for tests)
- [X] T007 [P] Implement `ViemPetRacingClient` in `src/lib/chain/ViemPetRacingClient.ts` using viem public/wallet clients from the AGW session (reads via `readContract`, writes via the AGW wallet client)
- [X] T008 Define `WalletSession`/`WalletActions` types and the `useWallet` hook in `src/hooks/useWallet.ts` per contracts/wallet-session.md (address, status, chainId, isCorrectChain, connect/disconnect/switchToAbstract)
- [X] T009 Wire a lazy/scoped `AbstractWalletProvider` (mainnet chainId 2741) around the Player subtree in `src/components/console/PlayerSection.tsx` via `next/dynamic` in `ConsoleShell.tsx` — MUST NOT load on boot/Spectator paths
- [X] T010 [P] Add `FakeWalletSession` test double in `src/hooks/FakeWalletSession.ts` (scriptable status/chainId/address)
- [X] T011 Add nav handling for the new player screens in `src/components/console/ConsoleShell.tsx` (screenDefaults for player-menu + player screen cases in renderScreen)
- [X] T012 Create `PlayerMenuScreen` skeleton in `src/components/console/screens/PlayerMenuScreen.tsx` (D-pad nav, chassis/pixel/SFX) and flip the `player` entry in `src/lib/config/menu.ts` to `state: "available"`, `destination: "player-menu"`
- [X] T012a Add a shared in-flight `TxState` store (React context) in `src/lib/chain/TxStatusContext.tsx` so a pending join/claim stays discoverable across navigation (covers the "tx pending while navigating away" edge case); surface a persistent indicator in `PlayerMenuScreen`

**Checkpoint**: Wallet connects in isolation, chain client injectable, Player menu reachable.
Spectator + boot still work with no wallet code loaded. Commit `feat(003): foundational boundaries`.

---

## Phase 3: User Story 1 — Connect wallet & view My Giglings (Priority: P1) 🎯 MVP

**Goal**: Player connects an Abstract wallet and sees owned giglings with full stats + eligibility.

**Independent Test**: Connect a wallet owning giglings → My Giglings lists each with
Start/Speed/Stamina/Finish, rarity, faction, ELO and an eligibility tag; empty + disconnect states
behave; Spectator unaffected.

### Tests for User Story 1 ⚠️

- [X] T013 [P] [US1] Unit test for eligibility classification in `tests/unit/eligibility.test.ts` (eligible / locked / cooldown / in-race)

### Implementation for User Story 1

- [X] T014 [P] [US1] Implement pure eligibility logic in `src/lib/player/eligibility.ts` returning the `EligibilityStatus` union from data-model.md
- [X] T015 [P] [US1] Add `OwnedGigling`/`EligibilityStatus` types in `src/lib/player/types.ts`
- [X] T016 [US1] Implement `useMyGiglings` hook in `src/hooks/useMyGiglings.ts` — reuse the F002 roster fetch with the connected wallet address and attach eligibility via `eligibility.ts`
- [X] T017 [US1] Implement connect/disconnect UX in `src/components/console/screens/PlayerMenuScreen.tsx` (uses `useWallet`; shows connected address; gates entries behind connection)
- [X] T018 [US1] Create `MyGiglingsScreen` in `src/components/console/screens/MyGiglingsScreen.tsx` rendering stats, rarity, faction, ELO and eligibility tag (reuse `StatBar`/`GiglingRow` components)
- [X] T019 [US1] Handle empty roster + disconnect + invalid-address states in MyGiglings/PlayerMenu with clear messaging; verify Spectator remains fully usable (FR-003)

**Checkpoint**: US1 fully functional — connect, roster with eligibility, empty/disconnect states.
Commit `feat(003): US1 connect + my giglings`.

---

## Phase 4: User Story 2 — Join an open race (Priority: P2)

**Goal**: Player joins an open race with an eligible gigling at the exact fee, then lands on the
live viewer.

**Independent Test**: With a connected wallet + eligible gigling + funds, select an open race →
see exact fee + projected payout → confirm → tx on chain 2741 → navigate to live race viewer;
negative paths (full race, gone-ineligible, rejected tx) blocked with reasons.

### Tests for User Story 2 ⚠️

- [X] T020 [P] [US2] Unit test for projected payout math in `tests/unit/payout.test.ts`
- [X] T021 [P] [US2] Unit test for `getRaceJoinFee`/`joinRace` request shaping via `FakePetRacingClient` in `tests/unit/petRacingClient.test.ts`

### Implementation for User Story 2

- [X] T022 [P] [US2] Implement projected payout estimator in `src/lib/player/payout.ts` (entryFee × participantCount − protocol cut; returns `bigint`, marked estimate)
- [X] T023 [US2] Implement `useJoinRace` hook in `src/hooks/useJoinRace.ts`: fetch fee (`getRaceJoinFee`), re-validate eligibility, check chain (`switchToAbstract` if needed) + funds, submit `joinRace`, publish `TxState` to the shared `TxStatusContext` (T012a) so it survives navigation
- [X] T024 [US2] Create `JoinRaceScreen` in `src/components/console/screens/JoinRaceScreen.tsx` — eligible-only gigling picker, exact fee + projected payout, confirm, tx status/errors
- [X] T025 [US2] Wire race selection from the existing race list to `join-race` and, on join success, navigate directly to the existing `LiveRaceScreen` for that race (FR-012)
- [X] T026 [US2] Block + message join when race not open, fee unfetchable, funds insufficient, or gigling went ineligible (FR-013, FR-020); ensure no gigling committed on failure

**Checkpoint**: US1 + US2 work independently. Commit `feat(003): US2 join race`.

---

## Phase 5: User Story 3 — Claim pending rewards (Priority: P3)

**Goal**: Badge alerts the player to unclaimed winnings; player claims each with one tap.

**Independent Test**: With unclaimed rewards, a badge shows on the Player menu entry; Claims view
lists each reward; claiming one removes it and drops the badge; failed claim leaves it pending.

### Tests for User Story 3 ⚠️

- [X] T027 [P] [US3] Unit test for pending-claim aggregation + count/total in `tests/unit/claims.test.ts`

### Implementation for User Story 3

- [X] T028 [P] [US3] Implement claim aggregation in `src/lib/player/claims.ts` (`listClaimable` → `PendingClaim[]` + `count` + `totalWei`, filtering amount > 0)
- [X] T029 [US3] Implement `usePendingClaims` hook in `src/hooks/usePendingClaims.ts`: resolve the owned-gigling id set for the connected address (own minimal fetch so US3 does not depend on `useMyGiglings`/US1), aggregate claims, expose badge count, submit `claimReward`, refresh on connect/resolve/after-claim
- [X] T030 [US3] Add the notification badge on the `player` entry/Player menu in `src/components/console/screens/PlayerMenuScreen.tsx` driven by `usePendingClaims().count` (FR-014)
- [X] T031 [US3] Create `ClaimsScreen` in `src/components/console/screens/ClaimsScreen.tsx` — list pending rewards with source label, one-tap claim, tx status via the shared `TxStatusContext` (T012a) so a pending claim survives navigation; remove on success, drop badge (FR-015..FR-018)

**Checkpoint**: All three stories independently functional. Commit `feat(003): US3 claim rewards`.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validation, hardening, and the mandatory PR-to-main.

- [X] T032 [P] Verify SFX + D-pad nav + chassis identity on all four new screens (FR-019)
- [X] T033 Confirm read/write separation: with no wallet, boot + Spectator load zero wallet/chain code (Principle II hard gate — PlayerSection dynamically imported via next/dynamic)
- [X] T034 Run `npm test && npm run lint && npm run build` — all green (132 tests, 0 errors, build OK)
- [X] T035 Run quickstart.md manual verification (US1/US2/US3 scenarios) on real Gigaverse data
- [X] T036 Open PR to `main`: title `feat(003): player mode — wallet + join/claim`, body references this tasks.md (final task; feature is not done until merged) — PR #3

---

## Phase 7: Live-Race Streaming Hardening (post-review)

**Purpose**: Post-PR fixes uncovered while watching real races against the live
Gigaverse game. The live race viewer streams the offchain simulation via the
`POST /race/{raceId}/tick` endpoint (growing tick batches) and replays it
client-side. A dev-only recorder/replay harness (`/dev/replay`, `recordings/`)
was added to reproduce races offline without spending daily race limits.

- [X] T037 Race recorder + replay harness: capture every poll/tick/socket event to
  `recordings/<session>/` (`/api/race-record`) and replay via `/dev/replay`
  (`PlaybackRacingApiClient`/`PlaybackRaceSocket`); replay skips the lobby and uses a
  faster poll cadence
- [X] T038 Race UI: hide rank labels during QUEUING (order is unknown pre-race), add a
  "▶ YOU" marker on the player's own gigling, and order lanes by lobby join order
  (`RaceTrack.tsx`, `LiveRaceScreen.tsx`)
- [X] T039 Fix self-healing tick stream in `src/hooks/useLiveRace.ts`: the poll loop
  now reschedules itself in `finally` after every attempt (success, empty, or error)
  so a single transient `/tick` failure can no longer kill streaming. Stream runs once
  per race (derived `shouldStream`) and is not torn down on resolving→resolved —
  removing the restart-from-zero and blank-QUEUING regressions. Recover from
  background-tab timer suspension on `visibilitychange`. (Root cause confirmed from a
  recording showing an 87s window with zero `/tick` fetches mid-race.)
- [X] T040 Fix build-blocking type errors (`ViemPetRacingClient` Transfer-event cast,
  `claims.test` partial-mock cast) and add `onAnyEvent` to the `RaceSocket` interface
- [X] T041 Add regression tests in `tests/unit/useLiveRace.test.ts` (renderHook): self-
  healing loop, animation starts during resolving, no restart-from-zero, pre-race
  QUEUING grid during setup. Pin behaviour per the constitution's test-stability rule
- [X] T042 Amend constitution to v1.2.0 — "Test stability (regression locks)" rule
- [X] T043 US3 manual verification on real wallet: claims badge shows count, Claims
  screen lists the pending reward, one-tap CLAIM submits the tx and clears the row.
  Fix claims badge to sit inline beside the CLAIMS label (was absolute-positioned at
  the row's right edge, small/misaligned) in `PlayerMenuScreen.tsx`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (P1)**: No dependencies — start immediately.
- **Foundational (P2)**: Depends on Setup — BLOCKS all user stories.
- **User Stories (P3–P5)**: All depend on Foundational. After that, US1/US2/US3 are independent
  and can proceed in priority order or in parallel.
- **Polish (P6)**: Depends on the desired stories being complete.

### User Story Dependencies

- **US1 (P1)**: After Foundational. No dependency on other stories (MVP).
- **US2 (P2)**: After Foundational. Reuses the F002 race list + LiveRaceScreen; independently testable.
- **US3 (P3)**: After Foundational. Independent — `usePendingClaims` (T029) resolves its own
  owned-gigling id set rather than depending on US1's `useMyGiglings`. Badge surfaces in the
  shared Player menu.

### Within Each User Story

- Tests (where present) written first and failing before implementation.
- Pure domain logic (`src/lib/player/*`) before hooks; hooks before screens.

### Parallel Opportunities

- Setup: T002, T003, T004 in parallel.
- Foundational: T006, T007, T010 in parallel (after T005 for the interface).
- US1: T013/T014/T015 in parallel; US2: T020/T021/T022 in parallel; US3: T027/T028 in parallel.
- With capacity, US1/US2/US3 can be built in parallel once Foundational is done.

---

## Parallel Example: Foundational

```bash
# After T005 (interface) lands:
Task: "Implement FakePetRacingClient in src/lib/chain/FakePetRacingClient.ts"
Task: "Implement ViemPetRacingClient in src/lib/chain/ViemPetRacingClient.ts"
Task: "Add FakeWalletSession test double in src/hooks/FakeWalletSession.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup → 2. Phase 2 Foundational → 3. Phase 3 US1 → **STOP & validate** connect + My
Giglings independently → demo-ready MVP.

### Incremental Delivery

Setup + Foundational → US1 (MVP) → US2 (join) → US3 (claims). Each story adds value without
breaking the previous one; Spectator stays fully usable throughout.

---

## Notes

- [P] = different files, no dependencies. [US#] maps each task to its story.
- All writes go through `src/lib/chain/PetRacingClient`; screens never call viem/AGW directly.
- Commit at the end of each phase (co-author: Sonnet 4.6). Creating the PR (T036) is the final task.
