"use client";

import { useCallback, useState } from "react";
import type { PetRacingClient } from "../lib/chain/PetRacingClient";
import { useTxStatus } from "../lib/chain/TxStatusContext";

export type JoinRaceState =
  | { kind: "idle" }
  | { kind: "validating" }
  | { kind: "approving" }
  | { kind: "submitting" }
  | { kind: "pending"; hash: string }
  | { kind: "success"; hash: string }
  | { kind: "error"; message: string };

export interface UseJoinRaceResult {
  state: JoinRaceState;
  joinRace: (input: { raceId: string; petId: string }) => Promise<void>;
  reset: () => void;
}

/**
 * Orchestrates the join-race flow:
 * 1. Fetches exact fee on-chain (not the REST estimate)
 * 2. Submits joinRace transaction
 * 3. Waits for receipt
 * 4. Updates TxStatusContext so PlayerMenu shows the pending indicator
 */
export function useJoinRace(chainClient: PetRacingClient | null, address: string | null): UseJoinRaceResult {
  const [state, setState] = useState<JoinRaceState>({ kind: "idle" });
  const { setTxState } = useTxStatus();

  const joinRace = useCallback(
    async ({ raceId, petId }: { raceId: string; petId: string }) => {
      if (!chainClient || !address) {
        setState({ kind: "error", message: "Wallet not connected" });
        return;
      }

      setState({ kind: "validating" });
      setTxState({ kind: "validating" });

      try {
        const feeWei = await chainClient.getRaceJoinFee(raceId, address);

        // GigaPetNFT must approve PetRacingSystem as operator before first joinRace
        const approved = await chainClient.isNftApproved(address);
        if (!approved) {
          setState({ kind: "approving" });
          setTxState({ kind: "submitting" });
          const { hash: approveHash } = await chainClient.approveNft();
          await chainClient.waitForReceipt(approveHash);
        }

        setState({ kind: "submitting" });
        setTxState({ kind: "submitting" });

        const { hash } = await chainClient.joinRace({ raceId, petId, feeWei });

        setState({ kind: "pending", hash });
        setTxState({ kind: "pending", hash });

        try {
          const receipt = await chainClient.waitForReceipt(hash);
          if (receipt.status === "reverted") {
            const msg = "Transaction reverted";
            setState({ kind: "error", message: msg });
            setTxState({ kind: "error", message: msg });
            return;
          }
        } catch {
          // Receipt polling timed out — tx was submitted and likely confirmed.
          // Navigate to live race so the player can see the result.
        }

        setState({ kind: "success", hash });
        setTxState({ kind: "success", hash });
      } catch (err) {
        const raw = err instanceof Error ? err.message : "Unknown error";
        // Trim viem's verbose error (first line only, max 120 chars)
        const message = raw.split("\n")[0].slice(0, 120);
        setState({ kind: "error", message });
        setTxState({ kind: "error", message });
      }
    },
    [chainClient, address, setTxState],
  );

  const reset = useCallback(() => {
    setState({ kind: "idle" });
    setTxState({ kind: "idle" });
  }, [setTxState]);

  return { state, joinRace, reset };
}
