"use client";

import { useEffect, useState } from "react";
import { FocusCursor } from "../FocusCursor";
import { useRaceList } from "../../../hooks/useRaceList";
import { useMyGiglings } from "../../../hooks/useMyGiglings";
import { useJoinRace } from "../../../hooks/useJoinRace";
import { estimatePayout, formatEth } from "../../../lib/player/payout";
import type { PetRacingClient } from "../../../lib/chain/PetRacingClient";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { RaceSocket } from "../../../lib/racing/RaceSocket";
import type { Race } from "../../../lib/racing/types";
import type { OwnedGigling } from "../../../lib/player/types";
import type { SfxId } from "../../../lib/sound/SoundEngine";

interface JoinRaceScreenProps {
  focusIndex: number;
  address: string | null;
  chainClient: PetRacingClient | null;
  apiClient: RacingApiClient;
  socket: RaceSocket;
  play: (id: SfxId) => void;
  onJoinSuccess: (raceId: string) => void;
  onFocusCountChange: (count: number) => void;
}

type JoinStep = "race-list" | "gigling-select" | "confirm";

export function JoinRaceScreen({
  focusIndex,
  address,
  chainClient,
  apiClient,
  socket,
  play,
  onJoinSuccess,
  onFocusCountChange,
}: JoinRaceScreenProps) {
  const { races, state: raceListState } = useRaceList(apiClient, socket);
  const { giglings } = useMyGiglings(address, chainClient, apiClient);
  const { state: joinState, joinRace, reset: resetJoin } = useJoinRace(chainClient, address);

  const [step, setStep] = useState<JoinStep>("race-list");
  const [selectedRace, setSelectedRace] = useState<Race | null>(null);
  const [selectedGigling, setSelectedGigling] = useState<OwnedGigling | null>(null);

  const openRaces = races.filter((r) => r.status === "open");
  const eligibleGiglings = giglings.filter((g) => g.eligibility.kind === "eligible");

  // Update focus count based on current step
  useEffect(() => {
    if (step === "race-list") onFocusCountChange(openRaces.length || 1);
    else if (step === "gigling-select") onFocusCountChange(eligibleGiglings.length || 1);
    else onFocusCountChange(1);
  }, [step, openRaces.length, eligibleGiglings.length, onFocusCountChange]);

  // On join success, navigate to live race view
  useEffect(() => {
    if (joinState.kind === "success" && selectedRace) {
      play("confirm");
      onJoinSuccess(selectedRace.id);
    }
  }, [joinState.kind, selectedRace, play, onJoinSuccess]);

  async function handleConfirm() {
    if (!selectedRace || !selectedGigling) return;
    play("confirm");
    await joinRace({ raceId: selectedRace.id, petId: selectedGigling.gigling.id });
  }

  if (step === "gigling-select") {
    return (
      <div className="w-full h-full flex flex-col bg-screen font-pixel">
        <Header title="Choose Gigling" onBack={() => { setStep("race-list"); resetJoin(); }} />
        <div className="flex-1 overflow-y-auto">
          {eligibleGiglings.length === 0 && (
            <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted px-4 text-center">
              No eligible giglings — all are locked or on cooldown
            </div>
          )}
          {eligibleGiglings.map((owned, i) => (
            <FocusCursor key={owned.gigling.id} active={i === focusIndex}>
              <button
                className="w-full px-3 py-2 border-b border-ink-muted/30 text-left"
                onClick={() => {
                  setSelectedGigling(owned);
                  setStep("confirm");
                  play("navigate");
                }}
              >
                <div className="text-[11px] sm:text-[8px] text-ink">{owned.gigling.name}</div>
                <div className="text-[9px] sm:text-[6px] text-ink-muted mt-0.5">
                  {owned.gigling.rarity.toUpperCase()}
                  {owned.gigling.elo != null && <span className="ml-2">ELO {owned.gigling.elo}</span>}
                </div>
              </button>
            </FocusCursor>
          ))}
        </div>
        <Footer hint="↑↓ MOVE · A SELECT · B BACK" />
      </div>
    );
  }

  if (step === "confirm" && selectedRace && selectedGigling) {
    const estimatedPayout =
      selectedRace.entryFeeWei != null && selectedRace.fieldSize && selectedRace.payoutBps
        ? estimatePayout(selectedRace.entryFeeWei, selectedRace.fieldSize, selectedRace.payoutBps)
        : null;

    return (
      <div className="w-full h-full flex flex-col bg-screen font-pixel">
        <Header title="Confirm Join" onBack={() => { setStep("gigling-select"); resetJoin(); }} />
        <div className="flex-1 flex flex-col justify-center px-4 gap-3">
          <InfoRow label="RACE" value={`#${selectedRace.id}`} />
          <InfoRow label="GIGLING" value={selectedGigling.gigling.name} />
          {selectedRace.entryFeeWei != null && (
            <InfoRow label="ENTRY FEE" value={formatEth(selectedRace.entryFeeWei)} />
          )}
          {estimatedPayout != null && (
            <InfoRow label="EST. 1ST" value={`~${formatEth(estimatedPayout)}`} />
          )}

          {joinState.kind === "error" && (
            <div className="text-[9px] sm:text-[6px] text-ink-muted text-center mt-2">
              {joinState.message}
            </div>
          )}

          <div className="mt-4">
            <FocusCursor active>
              <button
                className="w-full py-2 text-[11px] sm:text-[8px] text-highlight uppercase tracking-widest border border-highlight disabled:opacity-40"
                onClick={handleConfirm}
                disabled={
                  joinState.kind === "validating" ||
                  joinState.kind === "approving" ||
                  joinState.kind === "submitting" ||
                  joinState.kind === "pending"
                }
              >
                {joinState.kind === "validating" && "VALIDATING…"}
                {joinState.kind === "approving" && "APPROVING NFT…"}
                {joinState.kind === "submitting" && "SIGNING…"}
                {joinState.kind === "pending" && "PENDING…"}
                {(joinState.kind === "idle" || joinState.kind === "error") && "JOIN RACE"}
                {joinState.kind === "success" && "JOINED!"}
              </button>
            </FocusCursor>
          </div>
        </div>
        <Footer hint="A CONFIRM · B BACK" />
      </div>
    );
  }

  // Default: race list
  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel">
      <Header title="Open Races" />
      <div className="flex-1 overflow-y-auto">
        {(raceListState === "loading") && (
          <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </div>
        )}
        {raceListState === "empty" || openRaces.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted">
            No open races right now
          </div>
        ) : null}
        {raceListState === "error" && (
          <div className="flex items-center justify-center h-full text-[9px] sm:text-[6px] text-ink-muted px-4 text-center">
            Failed to load races — check connection
          </div>
        )}
        {raceListState === "ready" &&
          openRaces.map((race, i) => (
            <FocusCursor key={race.id} active={i === focusIndex}>
              <button
                className="w-full px-3 py-2 border-b border-ink-muted/30 text-left"
                onClick={() => {
                  setSelectedRace(race);
                  setStep("gigling-select");
                  play("navigate");
                }}
              >
                <div className="text-[11px] sm:text-[8px] text-ink">Race #{race.id}</div>
                <div className="text-[9px] sm:text-[6px] text-ink-muted mt-0.5">
                  {race.participantCount ?? 0} joined
                  {race.entryFeeWei != null && (
                    <span className="ml-2">{formatEth(race.entryFeeWei)} entry</span>
                  )}
                </div>
              </button>
            </FocusCursor>
          ))}
      </div>
      <Footer hint="↑↓ MOVE · A SELECT · B BACK" />
    </div>
  );
}

function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="flex-shrink-0 px-3 py-2 border-b border-ink-muted flex items-center gap-2">
      {onBack && (
        <button onClick={onBack} className="text-[9px] sm:text-[6px] text-ink-muted">
          ←
        </button>
      )}
      <div className="text-[10px] sm:text-[7px] text-highlight uppercase tracking-widest">{title}</div>
    </div>
  );
}

function Footer({ hint }: { hint: string }) {
  return (
    <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[9px] sm:text-[6px] text-ink-muted">
      {hint}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[10px] sm:text-[7px]">
      <span className="text-ink-muted">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  );
}
