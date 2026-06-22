"use client";

import { useEffect } from "react";
import { FocusCursor } from "../FocusCursor";
import { usePendingClaims } from "../../../hooks/usePendingClaims";
import { useJoinRace } from "../../../hooks/useJoinRace";
import { formatEth } from "../../../lib/player/payout";
import type { PetRacingClient } from "../../../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { PendingClaim } from "../../../lib/player/types";
import { useTxStatus } from "../../../lib/chain/TxStatusContext";
import { useCallback } from "react";
import { useState } from "react";

interface ClaimsScreenProps {
  focusIndex: number;
  address: string | null;
  chainClient: PetRacingClient | null;
  apiClient: RacingApiClient;
  onFocusCountChange: (count: number) => void;
}

export function ClaimsScreen({
  focusIndex,
  address,
  chainClient,
  apiClient,
  onFocusCountChange,
}: ClaimsScreenProps) {
  const { claims, loading, error, refetch } = usePendingClaims(
    address,
    chainClient as PetRacingClient,
    apiClient,
  );
  const { setTxState } = useTxStatus();
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    onFocusCountChange(claims.length || 1);
  }, [claims.length, onFocusCountChange]);

  const handleClaim = useCallback(
    async (claim: PendingClaim) => {
      if (!chainClient) return;
      const claimKey = `${claim.raceId}:${claim.giglingId}`;
      setClaimingId(claimKey);
      setClaimError(null);
      setTxState({ kind: "submitting" });

      try {
        const { hash } = await chainClient.claimReward({
          raceId: claim.raceId,
          petId: claim.giglingId,
        });
        setTxState({ kind: "pending", hash });
        const receipt = await chainClient.waitForReceipt(hash);
        if (receipt.status === "reverted") {
          setClaimError("Transaction reverted");
          setTxState({ kind: "error", message: "Transaction reverted" });
        } else {
          setTxState({ kind: "success", hash });
          refetch();
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        setClaimError(msg);
        setTxState({ kind: "error", message: msg });
      } finally {
        setClaimingId(null);
      }
    },
    [chainClient, setTxState, refetch],
  );

  const totalWei = claims.reduce((sum, c) => sum + c.amountWei, BigInt(0));

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel">
      <div className="flex-shrink-0 px-3 py-2 border-b border-ink-muted flex items-center justify-between">
        <div className="text-[18px] sm:text-[12px] text-highlight uppercase tracking-widest">
          Claims
        </div>
        {claims.length > 0 && (
          <div className="text-[12px] sm:text-[7px] text-ink-muted">
            Total: {formatEth(totalWei)}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {loading && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </div>
        )}

        {!loading && !address && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted px-4 text-center">
            Connect your wallet to view claims
          </div>
        )}

        {!loading && address && !error && claims.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <div className="text-[13px] sm:text-[9px] text-ink-muted">No pending claims</div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center px-4">
              Win races to earn rewards
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted px-4 text-center">
            Failed to load — check connection
          </div>
        )}

        {!loading &&
          claims.map((claim, i) => {
            const claimKey = `${claim.raceId}:${claim.giglingId}`;
            const isClaiming = claimingId === claimKey;
            return (
              <FocusCursor key={claimKey} active={i === focusIndex}>
                <div className="px-3 py-2 border-b border-ink-muted/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[14px] sm:text-[10px] text-ink truncate">{claim.label}</span>
                    <span className="text-[13px] sm:text-[9px] text-highlight flex-shrink-0 ml-2">
                      {formatEth(claim.amountWei)}
                    </span>
                  </div>
                  <button
                    className="text-[12px] sm:text-[7px] text-ink-muted underline underline-offset-2 disabled:opacity-40"
                    onClick={() => handleClaim(claim)}
                    disabled={!!claimingId}
                  >
                    {isClaiming ? "CLAIMING…" : "CLAIM"}
                  </button>
                </div>
              </FocusCursor>
            );
          })}

        {claimError && (
          <div className="px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
            {claimError}
          </div>
        )}
      </div>

      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
        ↑↓ MOVE &nbsp; A CLAIM &nbsp; B BACK
      </div>
    </div>
  );
}
