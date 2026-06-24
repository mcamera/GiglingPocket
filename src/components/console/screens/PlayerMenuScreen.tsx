"use client";

import { FocusCursor } from "../FocusCursor";
import { useWallet } from "../../../hooks/useWallet";
import { usePendingClaimsCount } from "../../../hooks/usePendingClaims";
import { useTxStatus } from "../../../lib/chain/TxStatusContext";
import type { PetRacingClient } from "../../../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";

const PLAYER_ENTRIES = [
  { id: "join-race",   label: "Join Race",   hint: "Enter an open race",    comingSoon: false },
  { id: "my-giglings", label: "My Giglings", hint: "View your roster",      comingSoon: false },
  { id: "my-replays",  label: "My Replays",  hint: "Watch your past races", comingSoon: false },
  { id: "claims",      label: "Claims",      hint: "Collect winnings",      comingSoon: false },
] as const;

const COMING_SOON_ENTRIES = [
  { id: "hatching", label: "Hatching", hint: "Hatch a new gigling" },
  { id: "breeding", label: "Breeding", hint: "Breed giglings"      },
] as const;

interface PlayerMenuScreenProps {
  focusIndex: number;
  chainClient: PetRacingClient;
  apiClient: RacingApiClient;
  onConnect: () => void;
  onDisconnect: () => void;
  onSelect?: (index: number) => void;
}

export function PlayerMenuScreen({
  focusIndex,
  chainClient,
  apiClient,
  onConnect,
  onDisconnect,
  onSelect,
}: PlayerMenuScreenProps) {
  const { address, status, isCorrectChain, switchToAbstract } = useWallet();
  const claimsCount = usePendingClaimsCount(
    status === "connected" ? address : null,
    chainClient,
    apiClient,
  );
  const { txState } = useTxStatus();

  const isConnected = status === "connected";

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-screen p-4 font-pixel">
      {/* Title only on the connected player menu — hidden on the wallet-connect screen */}
      {isConnected && isCorrectChain && (
        <div className="text-highlight text-[26px] sm:text-[18px] mb-2 tracking-widest uppercase">
          Player
        </div>
      )}

      {/* Wallet status line */}
      <div className="text-[12px] sm:text-[7px] mb-3 text-center">
        {status === "connecting" && (
          <span className="text-ink-muted motion-safe:animate-pulse">CONNECTING…</span>
        )}
        {status === "disconnected" && (
          <button
            onClick={onConnect}
            className="text-highlight underline underline-offset-2 tracking-wide"
          >
            Connect Wallet
          </button>
        )}
        {isConnected && !isCorrectChain && (
          <button
            onClick={switchToAbstract}
            className="text-ink-muted underline underline-offset-2"
          >
            Switch to Abstract
          </button>
        )}
        {isConnected && isCorrectChain && (
          <span className="text-ink-muted">
            {address?.slice(0, 6)}…{address?.slice(-4)}
            {" · "}
            <button onClick={onDisconnect} className="underline underline-offset-2">
              Disconnect
            </button>
          </span>
        )}
      </div>

      {/* Menu entries — only when connected on the right chain */}
      {isConnected && isCorrectChain ? (
        <>
          <nav className="space-y-3 w-full max-w-[200px] sm:max-w-[160px]" aria-label="Player menu">
            {PLAYER_ENTRIES.map((entry, i) => (
              <FocusCursor key={entry.id} active={i === focusIndex}>
                <button
                  className="w-full text-left text-[14px] sm:text-[10px] pl-4 py-1 uppercase tracking-wider"
                  role="menuitem"
                  aria-current={i === focusIndex ? true : undefined}
                  onClick={() => onSelect?.(i)}
                >
                  <span className="inline-flex items-center gap-1.5 align-middle">
                    {entry.label}
                    {entry.id === "claims" && claimsCount > 0 && (
                      <span className="inline-flex items-center justify-center bg-highlight text-screen text-[12px] sm:text-[9px] font-bold rounded-full h-[15px] min-w-[15px] px-1 leading-none">
                        {claimsCount}
                      </span>
                    )}
                  </span>
                  <div className="text-ink-muted text-[12px] sm:text-[7px] lowercase tracking-normal mt-0.5">
                    {entry.hint}
                  </div>
                </button>
              </FocusCursor>
            ))}
          </nav>

          {/* Coming soon — side by side row below main menu */}
          <div className="flex gap-3 mt-4 w-full max-w-[200px] sm:max-w-[160px] opacity-40">
            {COMING_SOON_ENTRIES.map((entry) => (
              <div key={entry.id} className="flex-1 border border-ink-muted/40 px-2 py-1.5">
                <div className="text-[12px] sm:text-[8px] uppercase tracking-wider text-ink-muted">
                  {entry.label}
                </div>
                <div className="text-[9px] sm:text-[6px] text-ink-muted/60 normal-case mt-0.5">
                  coming soon
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-[12px] sm:text-[7px] text-ink-muted text-center max-w-[160px]">
          Connect your Abstract wallet to race and claim rewards
        </div>
      )}

      {/* Persistent in-flight tx indicator */}
      {(txState.kind === "pending" || txState.kind === "submitting" || txState.kind === "validating") && (
        <div className="mt-4 text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse text-center">
          TX PENDING…
        </div>
      )}

      <div className="absolute bottom-3 text-ink-muted text-[12px] sm:text-[7px] text-center">
        ↑↓ MOVE &nbsp; A SELECT &nbsp; B BACK
      </div>
    </div>
  );
}
