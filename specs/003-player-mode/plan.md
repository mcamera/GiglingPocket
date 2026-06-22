# Implementation Plan: Player Mode (wallet + write actions)

**Branch**: `003-player-mode` | **Date**: 2026-06-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-player-mode/spec.md`

## Summary

Add a wallet-gated "Player" vertical slice on top of the existing F001 console shell and
F002 spectator reads. A player connects an Abstract Global Wallet, views their owned giglings
with stats + race-eligibility ("My Giglings"), joins an open race with an eligible gigling
(exact fee via `getRaceJoinFee`, projected payout, on-chain `joinRace` on chainId 2741, then
straight to the live viewer), and claims pending winnings (`claimReward`) surfaced by a badge
on the Player menu entry. The entire write path is quarantined behind a thin, injected chain
boundary so Spectator mode keeps working with no wallet, no login, and no transaction.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20)
**Primary Dependencies**: Next.js 16 (App Router) + React 19, Tailwind CSS; existing
`pusher-js`, `@tanstack/react-virtual`. New: Abstract Global Wallet SDK
(`@abstract-foundation/agw-react` + `@abstract-foundation/agw-client`) with `wagmi` + `viem`
(viem already mandated by the constitution) and `@tanstack/react-query` (wagmi peer).
**Storage**: N/A — no backend/DB. Wallet session lives in the wallet provider/React context;
no private keys or secrets persisted by the app.
**Testing**: Vitest with named fake classes for external I/O (chain client, wallet session,
REST). Cover non-UI logic only: eligibility rules, payout math, claim aggregation, chain client
request shaping. UI screens not required to have tests. Exception: the live-race tick stream in
`useLiveRace` is hook-tested with `@testing-library/react` `renderHook` (real timers + a fast
`pollIntervalMs`) because its self-healing loop is behaviour we must lock against regression.
**Target Platform**: Installable PWA hosted on Vercel; modern mobile/desktop browsers.
**Project Type**: Single Next.js web application (extends existing `src/` tree).
**Performance Goals**: 60 fps console UI; connect → roster visible < 30s (excluding wallet
provider latency); join interaction < 60s (excluding on-chain confirmation).
**Constraints**: Read/write separation is a hard gate — Spectator must remain fully usable with
no wallet. Write path targets Abstract mainnet chainId 2741 via `viem`/AGW. Wallet provider must
not load on or destabilize the spectator/boot path.
**Scale/Scope**: Solo demo scale. ~4 new screens (Player menu, My Giglings, Join Race, Claims),
1 new chain boundary (`PetRacingSystem`), 1 wallet boundary, ~4 new hooks. Scope limited to
`joinRace` + `claimReward`; JWT endpoints (use-item) and `createRace` host flow are out.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven Development First | ✅ PASS | Spec written and validated before this plan; P3 (player) follows P1→P2 ordering in ROADMAP. |
| II. Read/Write Separation (HARD GATE) | ✅ PASS | Writes flow only through a new injected chain/wallet boundary (`src/lib/chain`). Spectator screens take no new wallet dependency; Player screens are gated behind connection. Wallet provider is lazy/scoped so wallet-less users hit zero write code. Per constitution v1.1.1, on-chain `joinRace`/`claimReward` are gated behind the Abstract wallet signature alone (no JWT); JWT applies only to REST writes (use-item), which are out of scope here. |
| III. Experience-First, Minimally Functional | ✅ PASS | Reuses chassis, pixel font, D-pad nav, SFX (FR-019); real `joinRace`/`claimReward` on real contract, not a mock. |
| IV. Real Gigaverse Data Only (HARD GATE) | ✅ PASS | Owned giglings/eligibility from real Gigaverse REST; fee from real `getRaceJoinFee`; writes to the real `PetRacingSystem` contract. Fakes used only in tests. |
| V. Faithful 16-bit Art Direction | ✅ PASS | Player screens reuse the established 16-bit chassis/components; no monochrome default. |
| VI. Always Ship-Ready (HARD GATE) | ✅ PASS | Player slice sits behind the wallet boundary; a failing/incomplete write path cannot break Spectator or boot. `main` stays deployable; PR is the final task. |

**Result**: PASS — no violations. Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/003-player-mode/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (boundary interfaces + contract surface)
│   ├── chain-client.md
│   └── wallet-session.md
├── checklists/
│   └── requirements.md  # From /speckit.specify
└── tasks.md             # /speckit.tasks output (NOT created here)
```

### Source Code (repository root)

Extends the existing F001/F002 Next.js tree. New paths in **bold**.

```text
src/
├── app/
│   ├── ClientShell.tsx          # wrap with scoped wallet provider (lazy)
│   └── ...                      # boot/layout unchanged
├── lib/
│   ├── racing/                  # F002 read boundary — REUSED unchanged
│   │   ├── RacingApiClient.ts   # add getRaceJoinFee? NO — fee is on-chain (see research)
│   │   └── ...
│   ├── chain/                   # NEW write boundary (PetRacingSystem + Abstract)
│   │   ├── PetRacingClient.ts        # interface: getRaceJoinFee, joinRace, claimReward, listClaimable
│   │   ├── ViemPetRacingClient.ts    # viem/AGW-backed implementation
│   │   ├── FakePetRacingClient.ts    # named fake for tests
│   │   ├── abi.ts                    # PetRacingSystem ABI subset (read+write fns used)
│   │   └── constants.ts              # contract address, chainId 2741
│   ├── player/                  # NEW pure domain logic (testable, no I/O)
│   │   ├── eligibility.ts            # eligible vs locked/cooldown/in-race
│   │   ├── payout.ts                 # projected payout estimate
│   │   └── claims.ts                 # aggregate pending claims across giglings
│   └── nav/intents.ts           # add player screen ids
├── hooks/
│   ├── useWallet.ts             # NEW connect/disconnect/network state (AGW)
│   ├── useMyGiglings.ts         # NEW owned roster + eligibility (reuses roster fetch)
│   ├── useJoinRace.ts           # NEW fee fetch + validate + submit + navigate
│   └── usePendingClaims.ts      # NEW badge count + claim submission
└── components/console/screens/
    ├── PlayerMenuScreen.tsx     # NEW (replaces ComingSoon for player; badge host)
    ├── MyGiglingsScreen.tsx     # NEW
    ├── JoinRaceScreen.tsx       # NEW
    └── ClaimsScreen.tsx         # NEW

tests/ (or src/**/__tests__ per existing convention)
├── eligibility.test.ts
├── payout.test.ts
├── claims.test.ts
└── petRacingClient.test.ts      # request shaping via FakePetRacingClient
```

**Structure Decision**: Single Next.js app, extending the established `src/lib` (boundaries) /
`src/hooks` / `src/components/console/screens` layout. The new `src/lib/chain` boundary is the
sole write surface (mirrors how `src/lib/racing` is the read surface), and `src/lib/player`
holds pure, unit-tested domain logic. The Player menu entry flips from `coming-soon` to
`available` in `src/lib/config/menu.ts`; new `ScreenId`s are added to `src/lib/nav/intents.ts`.

## Complexity Tracking

No constitution violations — section intentionally empty.
