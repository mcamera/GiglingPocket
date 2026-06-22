# Contract: PetRacingClient (write/chain boundary)

The single project-owned interface for the on-chain write path. Mirrors how `RacingApiClient`
is the read boundary. Injected into hooks; backed by a `viem`/AGW implementation in production
and a `FakePetRacingClient` in tests (Development Standards: external I/O behind a thin interface,
mocked with named fakes).

**Location**: `src/lib/chain/PetRacingClient.ts`
**Contract**: `PetRacingSystem` @ `0x16e0B3D6394CE7597D34b73f5E5Fb165fD74394E`, Abstract mainnet
`chainId 2741`. Only `getRaceJoinFee` (read), `joinRace` (write), `claimReward` (write), and a
claimable read are in scope. `createRace` and JWT/use-item are explicitly excluded (FR-021).

## Interface

```ts
export interface PetRacingClient {
  /** Reads the exact entry fee for a race (wei). Throws on read failure → join blocked. */
  getRaceJoinFee(raceId: string): Promise<bigint>;

  /** Lists claimable rewards (wei) for the given giglings owned by the connected address. */
  listClaimable(giglingIds: string[]): Promise<Array<{ giglingId: string; amountWei: bigint }>>;

  /** Submits joinRace for an eligible gigling at the given fee. Returns tx hash. */
  joinRace(input: { raceId: string; giglingId: string; feeWei: bigint }): Promise<{ hash: string }>;

  /** Submits claimReward for one pending reward. Returns tx hash. */
  claimReward(input: { giglingId: string; raceId?: string }): Promise<{ hash: string }>;

  /** Resolves when a submitted tx is confirmed (or throws on revert/timeout). */
  waitForReceipt(hash: string): Promise<{ status: "success" | "reverted" }>;
}
```

## Behavioral contract

| Method | Pre-conditions | Success | Failure |
|--------|----------------|---------|---------|
| `getRaceJoinFee` | none (read-only) | resolves `bigint` wei | throws → caller blocks join, shows "fee unavailable" (FR-020) |
| `listClaimable` | connected address | array (may be empty) | throws → claims view shows error, badge unchanged |
| `joinRace` | connected + chain 2741 + eligible + funds ≥ fee | `{ hash }` | reject/revert throws → `TxState.error`, no commit, retryable (FR-013) |
| `claimReward` | connected + chain 2741 + reward pending | `{ hash }` | reject/revert throws → reward stays pending, retryable (FR-018) |
| `waitForReceipt` | valid hash | `status` | timeout/revert throws |

## Notes

- Implementation verifies the exact `getRaceJoinFee`/`joinRace`/`claimReward` ABI signatures
  against the deployed contract; the verified subset lives in `src/lib/chain/abi.ts`
  (`constants.ts` holds the address + chainId).
- The client never holds keys; signing is delegated to the AGW wallet client from `WalletSession`.
