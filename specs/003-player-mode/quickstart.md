# Quickstart: Player Mode (F003)

How to build, run, and verify the Player slice. Assumes F001/F002 already run locally.

## Prerequisites

- Node.js ≥ 20, repo installed (`npm install`).
- New deps (added during implementation):
  `@abstract-foundation/agw-react @abstract-foundation/agw-client wagmi viem @tanstack/react-query`.
- An Abstract Global Wallet (test account) that owns at least one gigling, with a small balance
  on Abstract mainnet (chainId 2741) to cover an entry fee.

## Run

```bash
npm run dev      # local dev
npm test         # unit tests (eligibility, payout, claims, chain client shaping)
npm run lint     # ESLint/Prettier
npm run build    # must stay green — main is always ship-ready
```

## Manual verification (maps to spec acceptance scenarios)

### US1 — Connect + My Giglings (P1)
1. Open the console, navigate **Home → Player** (entry is now `available`).
2. Choose **Connect**; complete the AGW flow → connected address shows.
3. Open **My Giglings** → each owned gigling shows Start/Speed/Stamina/Finish, rarity, faction,
   ELO, and an eligibility tag (eligible / locked / cooldown / in-race). (FR-004..FR-006)
4. With a wallet owning none → empty state; Spectator still works. **Disconnect** → wallet-less
   state, Spectator unaffected. (FR-002, FR-003)

### US2 — Join a race (P2)
1. From the existing **Race list**, select an open race → join screen shows only eligible
   giglings, the **exact entry fee** (from `getRaceJoinFee`) and a **projected payout (est.)**.
2. Pick an eligible gigling → confirm. If on the wrong chain, accept the switch to 2741 prompt.
3. Approve the wallet tx → on confirmation you land on the **live race viewer** for that race.
   (FR-007..FR-012)
4. Negative checks: full/started race → join disabled with reason; gigling gone ineligible →
   blocked on re-validate; rejected tx → clear error, retryable, nothing committed.
   (FR-013, FR-020)

### US3 — Claim rewards (P3)
1. With unclaimed winnings, a **badge** appears on the Player menu entry. (FR-014)
2. Open **Claims** → each pending reward is listed with its source. (FR-015)
3. Tap **Claim** on one → approve tx → on success it leaves the list and the badge count drops.
   (FR-016, FR-017)
4. Failed claim → reward stays, clear error, retryable. (FR-018)

## Boundaries to respect

- All writes go through `src/lib/chain/PetRacingClient`; never call viem/AGW directly from
  screens. Spectator screens take no wallet dependency (read/write separation, hard gate).
- Keep wallet provider lazy/scoped so boot + Spectator never load wallet code.
