"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { Gigling } from "../../../lib/racing/types";
import { useRoster } from "../../../hooks/useRoster";
import { readRosterHistory, pushRosterHistory, shortAddress } from "../../../lib/player/rosterHistory";
import { checkAddress } from "../../../lib/racing/address";
import { GiglingRow } from "../race/GiglingRow";

interface RosterScreenProps {
  focusIndex: number;
  apiClient: RacingApiClient;
  onSelectGigling: (gigling: Gigling) => void;
  onFocusCountChange?: (count: number) => void;
  /** Set by the screen so ConsoleShell's A button selects the focused gigling. */
  actionRef?: RefObject<(() => void) | null>;
  /** Last searched address, persisted by ConsoleShell so it survives navigation. */
  initialAddress?: string;
  onAddressChange?: (address: string) => void;
}

export function RosterScreen({ focusIndex, apiClient, onSelectGigling, onFocusCountChange, actionRef, initialAddress = "", onAddressChange }: RosterScreenProps) {
  const [addressInput, setAddressInput] = useState(initialAddress);
  const [history, setHistory] = useState<string[]>([]);
  const { giglings, state, lookup, reset } = useRoster(apiClient);
  const listRef = useRef<HTMLDivElement>(null);

  // Load persisted history + restore the previous search (cached → instant) on mount.
  useEffect(() => {
    setHistory(readRosterHistory());
    if (initialAddress) void lookup(initialAddress, { useCache: true });
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const virtualizer = useVirtualizer({
    count: giglings.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 40,
    overscan: 5,
  });

  // Report row count so the D-pad can move focus across the whole roster.
  useEffect(() => {
    if (state === "ready") onFocusCountChange?.(giglings.length || 1);
  }, [state, giglings.length, onFocusCountChange]);

  // Scroll the focused row into view as the D-pad moves (virtualized list).
  useEffect(() => {
    if (state === "ready" && giglings.length > 0) {
      virtualizer.scrollToIndex(focusIndex, { align: "auto" });
    }
  }, [focusIndex, state, giglings.length, virtualizer]);

  // Expose "select focused gigling" so ConsoleShell can trigger it on A.
  useEffect(() => {
    if (!actionRef) return;
    actionRef.current = () => {
      const gigling = giglings[focusIndex];
      if (gigling) onSelectGigling(gigling);
    };
  });

  const search = (addr: string) => {
    setAddressInput(addr);
    onAddressChange?.(addr);
    const check = checkAddress(addr);
    if (check.ok) setHistory(pushRosterHistory(check.normalized));
    void lookup(addr);
  };

  const handleSubmit = () => search(addressInput);

  const handleClear = () => {
    setAddressInput("");
    onAddressChange?.("");
    reset();
  };

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel">
      {/* Header */}
      <div className="flex-shrink-0 px-3 py-2 border-b border-ink-muted">
        <div className="text-[18px] sm:text-[12px] text-highlight uppercase tracking-widest mb-2">
          Roster
        </div>
        <div className="flex gap-1">
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="0x…"
            className="flex-1 bg-screen border border-ink-muted text-ink text-[12px] sm:text-[7px] px-2 py-1 outline-none focus:border-highlight min-w-0"
            aria-label="Wallet address"
          />
          <button
            onClick={handleSubmit}
            className="border border-ink-muted px-2 text-[12px] sm:text-[7px] text-ink-muted hover:text-ink hover:border-highlight flex-shrink-0"
          >
            GO
          </button>
          <button
            onClick={handleClear}
            disabled={!addressInput && state === "idle"}
            className="border border-ink-muted px-2 text-[12px] sm:text-[7px] text-ink-muted hover:text-ink hover:border-highlight flex-shrink-0 disabled:opacity-30"
          >
            CLEAR
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden" ref={listRef}>
        {(state === "idle") && (
          history.length > 0 ? (
            <div className="flex flex-col gap-1 px-3 py-2 overflow-y-auto h-full">
              <div className="text-[12px] sm:text-[7px] text-ink-muted uppercase tracking-widest mb-1">
                Recent
              </div>
              {history.map((addr) => (
                <button
                  key={addr}
                  onClick={() => search(addr)}
                  className="w-full text-left border border-ink-muted/30 hover:border-highlight px-2 py-1.5 text-[13px] sm:text-[9px] text-ink truncate"
                >
                  {shortAddress(addr)}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted px-4 text-center">
              Enter an address to view giglings
            </div>
          )
        )}

        {state === "loading" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </div>
        )}

        {state === "invalid" && (
          <div className="flex flex-col items-center justify-center h-full gap-2 px-4">
            <div className="text-[13px] sm:text-[9px] text-ink-muted">Invalid address</div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
              Enter a valid 0x wallet address
            </div>
          </div>
        )}

        {state === "error" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted px-4 text-center">
            Failed to load roster — check connection
          </div>
        )}

        {state === "empty" && (
          <div className="flex flex-col items-center justify-center h-full gap-2 px-4">
            <div className="text-[13px] sm:text-[9px] text-ink-muted">No giglings found</div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
              This address has no giglings
            </div>
          </div>
        )}

        {state === "ready" && (
          <div
            style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}
          >
            {virtualizer.getVirtualItems().map((vItem) => {
              const gigling = giglings[vItem.index];
              return (
                <div
                  key={vItem.key}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    transform: `translateY(${vItem.start}px)`,
                    height: `${vItem.size}px`,
                  }}
                >
                  <button
                    className="w-full h-full text-left"
                    onClick={() => onSelectGigling(gigling)}
                    tabIndex={-1}
                  >
                    <GiglingRow
                      gigling={gigling}
                      active={vItem.index === focusIndex}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
        ↑↓ MOVE &nbsp; A SELECT &nbsp; B BACK
      </div>
    </div>
  );
}
