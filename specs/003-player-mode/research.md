# Phase 0 Research: Player Mode

Resolves the unknowns in the plan's Technical Context. Each item: Decision / Rationale /
Alternatives considered.

## 1. Abstract wallet integration (Next.js App Router, React 19)

**Decision**: Use the Abstract Global Wallet SDK via `@abstract-foundation/agw-react`
(`AbstractWalletProvider`, `useLoginWithAbstract`, `useAbstractClient`) layered on `wagmi` +
`viem` + `@tanstack/react-query`. Configure for Abstract mainnet (`chainId 2741`). Wrap only the
Player subtree (inside `ClientShell`) and lazy-load the provider so boot/Spectator never pull in
wallet code.

**Rationale**: AGW is the SDK named in the spec and the canonical connector for Abstract; it
rides on wagmi/viem, and viem is already mandated by the constitution. Scoping + lazy-loading the
provider satisfies the read/write-separation hard gate (Principle II) and keeps `main`
ship-ready (Principle VI) — a wallet failure cannot reach the spectator path.

**Alternatives considered**:
- Raw `viem` `WalletClient` with a generic injected connector — rejected: spec explicitly
  requires the Abstract Global Wallet SDK; AGW handles the smart-account/session UX.
- RainbowKit/ConnectKit multi-wallet UI — rejected: extra surface/bundle for a single-wallet
  hackathon scope; AGW already provides the connect flow.
- Wrapping the whole app in the provider — rejected: violates the isolation gate and risks the
  always-shippable spectator slice.

## 2. Exact entry fee — `getRaceJoinFee`

**Decision**: Treat `getRaceJoinFee` as a **read on the `PetRacingSystem` contract** at
`0x16e0B3D6394CE7597D34b73f5E5Fb165fD74394E` (chainId 2741), called through `viem`
`publicClient.readContract`, exposed via the new `PetRacingClient.getRaceJoinFee(raceId)`
boundary. The returned wei value is passed verbatim as the `value`/arg of `joinRace`.

**Rationale**: Constitution lists `joinRace`/`claimReward` as contract writes on this address;
the join fee is naturally a sibling view function on the same contract. Reading on-chain
guarantees the "exact" fee (FR-008) rather than approximating from REST. If the fee cannot be
read, the join is blocked (FR-020) rather than guessing.

**Alternatives considered**:
- A REST endpoint for the fee — rejected: not in the documented read base; on-chain read is
  authoritative and matches the `getRaceJoinFee` naming.
- Hardcoding a fee — rejected: violates "exact fee" and Real-Data principle.

**Open implementation note**: confirm the exact ABI signature (`getRaceJoinFee(uint raceId)` vs
fee-per-race struct) against the deployed contract during implementation; `abi.ts` holds the
verified subset. This does not block planning.

## 3. Projected payout

**Decision**: Compute a **client-side estimate** in `src/lib/player/payout.ts` from data already
available: `entryFee × participantCount` minus any protocol cut exposed by the contract/race
data. Display it explicitly as an estimate, not a guarantee (Assumption in spec).

**Rationale**: No authoritative "projected payout" feed is required by scope; an estimate from
fee + field size is meaningful to the player and fully testable (pure function). Keeps payout
math in unit-tested domain code per Development Standards.

**Alternatives considered**:
- Reading a prize-pool view per race — adopt opportunistically if the contract exposes it; the
  pure estimator is the fallback so the feature ships regardless.

## 4. Eligibility (eligible vs locked / cooldown / in-race)

**Decision**: Derive eligibility in `src/lib/player/eligibility.ts` as a pure function over the
owned gigling's state + active-race membership, returning a discriminated status
(`eligible | locked | cooldown | in-race`). Source signals come from the existing Gigaverse REST
reads (pet stats / race history already used by `useRoster`) plus the current race list.

**Rationale**: Pure, testable, no new backend (Assumption). Reuses F002 read boundary; matches
FR-006/FR-009. Re-validation before submit (FR-009) calls the same function with fresh data.

**Alternatives considered**:
- Trusting a single REST "eligible" flag — kept if present, but the explicit reason breakdown is
  needed for the UI, so the function normalizes whatever signals exist into the status union.

## 5. Unclaimed-reward detection + badge

**Decision**: Expose `PetRacingClient.listClaimable(address | giglingIds)` (a contract read of
claimable amounts per gigling) and aggregate in `src/lib/player/claims.ts` into a list +
count. The Player menu badge reads this count. Refresh on Player-mode activity (on connect, after
a race resolves, after a claim) — pull, not push (Assumption).

**Rationale**: Claimable state is on-chain; reading per owned gigling is authoritative and fits
the `claimReward(giglingId/raceId)` write that follows. Pull-refresh is adequate for demo scale
and avoids extra realtime plumbing.

**Alternatives considered**:
- Listening on Pusher for resolve events to trigger refresh — nice-to-have; the simpler activity
  triggered refresh ships first and a Pusher nudge can be added without changing the contract.

## 6. Network / chain handling

**Decision**: Read connected chain from wagmi/AGW; if not `2741`, surface a switch-network prompt
(via the SDK) before any write (FR-011). Insufficient-funds and fee-fetch-failure are checked
before submit (FR-020) and block with a message.

**Rationale**: Standard wagmi/AGW network + balance reads make these guard rails cheap and keep
failures recoverable (FR-013/FR-018).

## 7. Testing strategy for the write path

**Decision**: `FakePetRacingClient` and a fake wallet session implement the same interfaces as
the viem-backed versions; unit tests cover `eligibility`, `payout`, `claims`, and chain-client
request shaping. No live-chain calls in tests (Development Standards: external I/O mocked with
named fakes).

**Rationale**: Keeps tests F.I.R.S.T and the suite single-command runnable; satisfies the
"critical non-UI logic only" testing scope.

## Resolved unknowns

All Technical Context items are resolved; no remaining NEEDS CLARIFICATION. Two implementation
details (exact `getRaceJoinFee`/`claimReward` ABI signatures, presence of an on-chain prize-pool
view) are confirmed against the deployed contract at build time and isolated in `abi.ts` /
`payout.ts`; neither blocks the design.
