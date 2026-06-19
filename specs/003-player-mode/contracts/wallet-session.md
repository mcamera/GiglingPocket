# Contract: WalletSession (wallet boundary)

Thin, project-owned surface over the Abstract Global Wallet SDK so screens/hooks depend on a
stable shape rather than on AGW/wagmi internals. Exposed through a React hook (`useWallet`) backed
by the scoped, lazy-loaded `AbstractWalletProvider`.

**Location**: `src/hooks/useWallet.ts` (+ provider wiring in `src/app/ClientShell.tsx`)

## Surface

```ts
export interface WalletSession {
  address: string | null;
  status: "disconnected" | "connecting" | "connected";
  chainId: number | null;
  isCorrectChain: boolean;        // chainId === 2741
}

export interface WalletActions {
  connect(): Promise<void>;       // launches AGW login flow
  disconnect(): Promise<void>;    // returns to wallet-less state (FR-002)
  switchToAbstract(): Promise<void>; // prompts switch to chainId 2741 (FR-011)
}

export function useWallet(): WalletSession & WalletActions;
```

## Behavioral contract

- `connect()` starts the AGW flow; on success `status → "connected"` and `address` is set
  (FR-001). On user-cancel it returns to `disconnected` without throwing to the UI.
- `disconnect()` always returns to `disconnected`/`null` and MUST NOT mutate any Spectator state
  (FR-002, FR-003).
- Write actions read `isCorrectChain`; when `false`, the UI calls `switchToAbstract()` before
  submitting (FR-011).
- The provider is mounted only around the Player subtree and lazy-loaded, so wallet-less users
  (Spectator/boot) never instantiate it (Principle II, Principle VI).

## Test double

`FakeWalletSession` implements the same shape with scriptable `status`/`chainId`/`address` for
unit-testing eligibility/fee/claim flows without a live wallet.
