"use client";

import { useEffect, useRef } from "react";
import { FocusCursor } from "../FocusCursor";
import { StatBar } from "../race/StatBar";
import { useMyGiglings } from "../../../hooks/useMyGiglings";
import type { PetRacingClient } from "../../../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { OwnedGigling, EligibilityStatus } from "../../../lib/player/types";

interface MyGiglingsScreenProps {
  focusIndex: number;
  address: string | null;
  chainClient: PetRacingClient | null;
  apiClient: RacingApiClient;
  onFocusCountChange: (count: number) => void;
}

const ELIGIBILITY_LABEL: Record<EligibilityStatus["kind"], string> = {
  eligible: "READY",
  locked: "LOCKED",
  cooldown: "COOLDOWN",
  "in-race": "RACING",
};

const ELIGIBILITY_COLOR: Record<EligibilityStatus["kind"], string> = {
  eligible: "text-highlight",
  locked: "text-ink-muted",
  cooldown: "text-ink-muted",
  "in-race": "text-ink",
};

export function MyGiglingsScreen({
  focusIndex,
  address,
  chainClient,
  apiClient,
  onFocusCountChange,
}: MyGiglingsScreenProps) {
  const { giglings, state } = useMyGiglings(address, chainClient, apiClient);

  useEffect(() => {
    onFocusCountChange(giglings.length || 1);
  }, [giglings.length, onFocusCountChange]);

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel overflow-hidden">
      <div className="flex-shrink-0 px-3 py-2 border-b border-ink-muted">
        <div className="text-[18px] sm:text-[12px] text-highlight uppercase tracking-widest">
          My Giglings
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {(state === "idle" || state === "loading") && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </div>
        )}

        {state === "no-wallet" && (
          <div className="flex items-center justify-center h-full px-4 text-center text-[12px] sm:text-[7px] text-ink-muted">
            Connect your wallet to see your giglings
          </div>
        )}

        {state === "empty" && (
          <div className="flex flex-col items-center justify-center h-full gap-2 px-4">
            <div className="text-[13px] sm:text-[9px] text-ink-muted">No giglings found</div>
            <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
              This wallet has no giglings
            </div>
          </div>
        )}

        {state === "error" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted px-4 text-center">
            Failed to load — check connection
          </div>
        )}

        {state === "ready" &&
          giglings.map((owned, i) => (
            <OwnedGiglingRow key={owned.gigling.id} owned={owned} active={i === focusIndex} />
          ))}
      </div>

      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
        ↑↓ MOVE &nbsp; B BACK
      </div>
    </div>
  );
}

function OwnedGiglingRow({ owned, active }: { owned: OwnedGigling; active: boolean }) {
  const { gigling, eligibility } = owned;
  const rowRef = useRef<HTMLDivElement>(null);
  // Keep the d-pad-focused row in view (the list is taller than the screen).
  useEffect(() => {
    if (active) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <FocusCursor active={active}>
      <div ref={rowRef} className="px-3 py-2 border-b border-ink-muted/30">
        {/* Faction · rarity · ELO (emphasis) + eligibility badge */}
        <div className="flex items-center justify-between mb-0.5 min-w-0">
          <span className="text-[14px] sm:text-[10px] text-ink truncate min-w-0">
            {gigling.hatched ? (
              <>
                {gigling.faction && <>{gigling.faction}<span className="text-ink-muted"> · </span></>}
                {gigling.rarity.toUpperCase()}
                {gigling.elo != null && <><span className="text-ink-muted"> · </span>ELO {gigling.elo}</>}
              </>
            ) : (
              "EGG"
            )}
          </span>
          <span className={`text-[12px] sm:text-[7px] flex-shrink-0 ml-2 ${ELIGIBILITY_COLOR[eligibility.kind]}`}>
            {ELIGIBILITY_LABEL[eligibility.kind]}
          </span>
        </div>
        {/* Gigling code (de-emphasised) */}
        <div className="text-[12px] sm:text-[7px] text-ink-muted mb-1.5 truncate">{gigling.name}</div>
        {/* Stat reveals (0–10): each race progressively reveals the gigling's hidden stats */}
        {gigling.hatched && (gigling.stats.start > 0 || gigling.stats.speed > 0 || gigling.stats.stamina > 0 || gigling.stats.finish > 0) && (
          <div className="space-y-0.5">
            <StatBar label="START" value={gigling.stats.start} max={10} />
            <StatBar label="SPEED" value={gigling.stats.speed} max={10} />
            <StatBar label="STAM" value={gigling.stats.stamina} max={10} />
            <StatBar label="FINISH" value={gigling.stats.finish} max={10} />
          </div>
        )}
        {/* Race performance ranges (min–max possible per stat during a race) */}
        {gigling.ranges && (
          <div className="grid grid-cols-2 gap-x-2 text-[10px] sm:text-[7px] text-ink-muted mt-1">
            <span>STR {gigling.ranges.start.min}–{gigling.ranges.start.max}</span>
            <span>SPD {gigling.ranges.speed.min}–{gigling.ranges.speed.max}</span>
            <span>STM {gigling.ranges.stamina.min}–{gigling.ranges.stamina.max}</span>
            <span>FIN {gigling.ranges.finish.min}–{gigling.ranges.finish.max}</span>
          </div>
        )}
      </div>
    </FocusCursor>
  );
}
