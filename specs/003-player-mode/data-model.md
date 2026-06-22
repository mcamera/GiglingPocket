# Phase 1 Data Model: Player Mode

Entities are TypeScript types layered on the existing `src/lib/racing/types.ts`. New types live
in `src/lib/chain` (boundary) and `src/lib/player` (domain). No persistence — all state is
in-memory (React context/hooks).

## WalletSession

The connected Abstract wallet context that authorizes writes.

| Field | Type | Notes |
|-------|------|-------|
| `address` | `string \| null` | Connected account (checksummed); `null` when disconnected. |
| `status` | `"disconnected" \| "connecting" \| "connected"` | Connection lifecycle. |
| `chainId` | `number \| null` | Active chain; writes require `2741`. |
| `isCorrectChain` | `boolean` | Derived: `chainId === 2741`. |

**Rules**: All write actions require `status === "connected"` and `isCorrectChain === true`
(FR-010, FR-011). Disconnect resets to `disconnected`/`null` and must not affect Spectator state
(FR-002, FR-003).

## OwnedGigling

Extends the existing `Gigling` with race eligibility. Reuses `GiglingStats`
(start/speed/stamina/finish), `rarity`, `faction`, `elo` from `types.ts`.

| Field | Type | Notes |
|-------|------|-------|
| `gigling` | `Gigling` | Existing entity (stats, rarity, faction, elo, ownerAddress). |
| `eligibility` | `EligibilityStatus` | Discriminated status (below). |

### EligibilityStatus

```text
type EligibilityStatus =
  | { kind: "eligible" }
  | { kind: "locked" }
  | { kind: "cooldown"; until?: number }   // epoch ms if known
  | { kind: "in-race"; raceId?: string };
```

**Rules**: Only `kind: "eligible"` giglings are selectable for join (FR-006, FR-009). The status
is recomputed immediately before submit for re-validation.

## JoinableRace

A view over an existing open `Race` (from F002) enriched with cost data for the join screen.

| Field | Type | Notes |
|-------|------|-------|
| `race` | `Race` | Existing entity; must have an "open" status to be joinable. |
| `entryFeeWei` | `bigint` | From `getRaceJoinFee(raceId)` (FR-008). |
| `projectedPayoutWei` | `bigint` | Estimate from `payout.ts` (FR-008, marked estimate). |
| `isJoinable` | `boolean` | Derived: open + not full + not started. |

**Rules**: Join is blocked (with reason) when `!isJoinable`, when `entryFeeWei` cannot be
fetched, or when funds are insufficient (FR-020).

## PendingClaim

An unclaimed reward tied to a resolved race and an owned gigling.

| Field | Type | Notes |
|-------|------|-------|
| `giglingId` | `string` | Owning gigling. |
| `raceId` | `string \| null` | Source race when known (for display). |
| `amountWei` | `bigint` | Claimable amount (> 0 to appear). |
| `label` | `string` | Human label identifying the source (FR-015). |

**Aggregate**: `PendingClaims = { items: PendingClaim[]; count: number; totalWei: bigint }`.
`count` drives the Player-menu badge (FR-014, FR-017).

## Transaction lifecycle (shared, in-memory)

Both join and claim share a status machine surfaced to the UI for recoverable errors
(FR-013, FR-018):

```text
type TxState =
  | { kind: "idle" }
  | { kind: "validating" }      // eligibility / fee / funds / chain checks
  | { kind: "submitting" }      // awaiting wallet signature + broadcast
  | { kind: "pending"; hash: string }
  | { kind: "success"; hash: string }
  | { kind: "error"; message: string };   // includes offending value per Dev Standards
```

**Rules**: A failed/rejected tx returns to `error` and leaves no gigling committed (join) /
the reward in the list (claim); the action remains retryable.

## Navigation additions

`ScreenId` (in `src/lib/nav/intents.ts`) gains: `player-menu`, `my-giglings`, `join-race`,
`claims`. The `player` menu entry in `src/lib/config/menu.ts` flips `state: "coming-soon"` →
`"available"` with `destination: "player-menu"`.

## Relationships

```text
WalletSession (1) ──owns──> OwnedGigling (0..n)
OwnedGigling   ──when eligible──> can enter ──> JoinableRace (the open Race from F002)
OwnedGigling   ──when won & unclaimed──> PendingClaim (0..n) ──aggregate──> badge count
JoinableRace.race  ──after successful join──> existing F002 LiveRaceScreen
```
