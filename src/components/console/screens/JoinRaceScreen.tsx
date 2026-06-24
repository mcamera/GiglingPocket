"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { FocusCursor } from "../FocusCursor";
import { LiveRaceScreen } from "./LiveRaceScreen";
import { useRaceList } from "../../../hooks/useRaceList";
import { useMyGiglings } from "../../../hooks/useMyGiglings";
import { useJoinRace } from "../../../hooks/useJoinRace";
import { formatEth } from "../../../lib/player/payout";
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
  onJoinSuccess: (raceId: string, petId: string) => void;
  onFocusCountChange: (count: number, resetIndex?: number) => void;
  actionRef?: RefObject<(() => void) | null>;
  closeRef?: RefObject<(() => void) | null>;
  navRef?: RefObject<((intent: "Up" | "Down") => void) | null>;
  onPhaseChange?: (phase: "menu" | "racing" | "standings") => void;
}

export function JoinRaceScreen({
  focusIndex,
  address,
  chainClient,
  apiClient,
  socket,
  play,
  onJoinSuccess,
  onFocusCountChange,
  actionRef,
  closeRef,
  navRef,
  onPhaseChange,
}: JoinRaceScreenProps) {
  const { races, state: raceListState } = useRaceList(apiClient, socket);
  const { giglings } = useMyGiglings(address, chainClient, apiClient);
  const { state: joinState, joinRace, reset: resetJoin } = useJoinRace(chainClient, address);

  const [selectedRace, setSelectedRace] = useState<Race | null>(null);
  const [giglingModalOpen, setGiglingModalOpen] = useState(false);
  const [selectedGigling, setSelectedGigling] = useState<OwnedGigling | null>(null);
  const [modalFocusIdx, setModalFocusIdx] = useState(0);
  // Lobby = viewing the selected race's live "waiting for players" screen before joining.
  const lobbyOpen = selectedRace !== null && !giglingModalOpen;
  const modalOpen = selectedRace !== null && giglingModalOpen;

  const openRaces = races.filter((r) => r.status === "open");
  const eligibleGiglings = giglings.filter((g) => g.eligibility.kind === "eligible");

  const openRacesRef = useRef<Race[]>([]);
  const eligibleGiglingsRef = useRef<OwnedGigling[]>([]);
  const closeModalRef = useRef<() => void>(() => {});
  const giglingItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useLayoutEffect(() => {
    openRacesRef.current = openRaces;
    eligibleGiglingsRef.current = eligibleGiglings;
  });

  function closeLobby() {
    setSelectedRace(null);
    setGiglingModalOpen(false);
    setSelectedGigling(null);
    setModalFocusIdx(0);
    resetJoin();
    // Reset music to menu — the inline live-race lobby unmounts and can no longer report phase.
    onPhaseChange?.("menu");
  }

  function openGiglingModal() {
    setGiglingModalOpen(true);
    setModalFocusIdx(0);
    play("navigate");
  }

  function closeGiglingModal() {
    setGiglingModalOpen(false);
    setSelectedGigling(null);
    setModalFocusIdx(0);
    resetJoin();
  }

  // Keep closeRef in sync — B closes gigling modal if open, else closes the lobby
  useLayoutEffect(() => {
    closeModalRef.current = modalOpen ? closeGiglingModal : closeLobby;
    if (closeRef) closeRef.current = (lobbyOpen || modalOpen) ? () => closeModalRef.current() : null;
    // D-pad navigation: the lobby has no selectable items (A = JOIN, B = BACK);
    // only the gigling modal navigates a list / confirm-back pair.
    if (navRef) {
      if (modalOpen) {
        navRef.current = (intent: "Up" | "Down") => {
          const count = selectedGigling
            ? 2
            : eligibleGiglingsRef.current.length || 1;
          setModalFocusIdx((prev) =>
            intent === "Up" ? Math.max(0, prev - 1) : Math.min(count - 1, prev + 1),
          );
        };
      } else {
        navRef.current = null;
      }
    }
  });

  // Blur native focus when any overlay opens to avoid ghost focus rings
  useEffect(() => {
    if (lobbyOpen || modalOpen) (document.activeElement as HTMLElement | null)?.blur();
  }, [lobbyOpen, modalOpen]);

  async function handleJoin() {
    if (!selectedRace || !selectedGigling) return;
    play("confirm");
    await joinRace({ raceId: selectedRace.id, petId: selectedGigling.gigling.id });
  }

  // A button behaviour per phase:
  // race-list → open lobby; lobby → JOIN opens gigling modal;
  // gigling modal, no selection → pick gigling; with selection → JOIN(0)/BACK(1)
  useEffect(() => {
    if (!actionRef) return;
    if (!lobbyOpen && !modalOpen) {
      actionRef.current = () => {
        const race = openRacesRef.current[focusIndex];
        if (!race) return;
        setSelectedRace(race);
        setModalFocusIdx(0);
        play("navigate");
      };
    } else if (lobbyOpen) {
      actionRef.current = openGiglingModal;
    } else if (!selectedGigling) {
      actionRef.current = () => {
        const owned = eligibleGiglingsRef.current[modalFocusIdx];
        if (!owned) return;
        setSelectedGigling(owned);
        setModalFocusIdx(0);
        play("confirm");
      };
    } else {
      if (modalFocusIdx === 0) {
        actionRef.current = () => { void handleJoin(); };
      } else {
        actionRef.current = () => { closeModalRef.current(); };
      }
    }
  });

  // Focus count: only the race list uses global focusIndex; overlays use local modalFocusIdx
  useEffect(() => {
    if (!lobbyOpen && !modalOpen) onFocusCountChange(openRaces.length || 1);
  }, [lobbyOpen, modalOpen, openRaces.length, onFocusCountChange]);

  // Auto-scroll gigling list when modal focus changes
  useEffect(() => {
    if (modalOpen && !selectedGigling) {
      giglingItemRefs.current[modalFocusIdx]?.scrollIntoView({ block: "nearest" });
    }
  }, [modalFocusIdx, modalOpen, selectedGigling]);

  // Navigate to live race on success
  useEffect(() => {
    if (joinState.kind === "success" && selectedRace) {
      play("confirm");
      onJoinSuccess(selectedRace.id, selectedGigling?.gigling.id ?? "");
    }
  }, [joinState.kind, selectedRace, play, onJoinSuccess]);

  const joinBusy =
    joinState.kind === "validating" ||
    joinState.kind === "approving" ||
    joinState.kind === "submitting" ||
    joinState.kind === "pending";

  const joinLabel =
    joinState.kind === "validating" ? "VALIDATING…" :
    joinState.kind === "approving"  ? "APPROVING NFT…" :
    joinState.kind === "submitting" ? "SIGNING…" :
    joinState.kind === "pending"    ? "PENDING…" :
    joinState.kind === "success"    ? "JOINED!" :
    "JOIN RACE";

  const joinBtnFocused = modalOpen && !!selectedGigling && modalFocusIdx === 0;
  const backBtnFocused = modalOpen && !!selectedGigling && modalFocusIdx === 1;

  // A race is selected — show its live lobby ("WAITING FOR PLAYERS"), identical to the
  // spectator live-race screen, with a JOIN RACE button. The gigling picker overlays on top.
  if (selectedRace) {
    return (
      <div className="w-full h-full relative font-pixel">
        <LiveRaceScreen
          raceId={selectedRace.id}
          apiClient={apiClient}
          socket={socket}
          playSfx={play}
          onJoinRace={openGiglingModal}
          onBack={closeLobby}
          onPhaseChange={onPhaseChange}
        />

        {/* Gigling selection modal — opens after pressing JOIN RACE */}
        {modalOpen && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-xs border border-highlight/60 shadow-[4px_4px_0_rgba(0,0,0,0.9)] bg-screen flex flex-col max-h-full">

              <div className="flex-shrink-0 border-b border-ink-muted/40 px-3 py-2">
                <div className="text-[14px] sm:text-[10px] text-ink leading-tight">
                  {selectedRace.name ?? "Custom Race"}
                </div>
                <div className="flex gap-3 mt-1.5 text-[12px] sm:text-[7px] text-ink-muted">
                  <span className="whitespace-nowrap">{selectedRace.participantCount ?? 0}/{selectedRace.fieldSize ?? "?"} players</span>
                  <span className="whitespace-nowrap">fee: {selectedRace.entryFeeWei != null && selectedRace.entryFeeWei > 0n ? formatEth(selectedRace.entryFeeWei) : "FREE"}</span>
                </div>
              </div>

              <div className="flex-shrink-0 flex items-center justify-center px-3 py-1.5 border-b border-ink-muted/20">
                <span className="text-[12px] sm:text-[7px] text-ink-muted uppercase tracking-widest">
                  Select a Gigling
                </span>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain">
                {eligibleGiglings.length === 0 && (
                  <div className="flex items-center justify-center py-6 text-[12px] sm:text-[7px] text-ink-muted text-center px-3">
                    No eligible giglings — all locked or on cooldown
                  </div>
                )}
                {eligibleGiglings.map((owned, i) => {
                  const isSelected = selectedGigling?.gigling.id === owned.gigling.id;
                  const isFocused = !selectedGigling && i === modalFocusIdx;
                  return (
                    <FocusCursor key={owned.gigling.id} active={isFocused}>
                      <button
                        ref={(el) => { giglingItemRefs.current[i] = el; }}
                        className="w-full px-3 py-2 text-left border-b border-ink-muted/20 last:border-b-0"
                        onClick={() => { setSelectedGigling(owned); setModalFocusIdx(0); play("confirm"); }}
                      >
                        <div className={`flex items-center justify-between gap-2 ${isSelected ? "text-highlight" : "text-ink"}`}>
                          <span className="text-[13px] sm:text-[9px] truncate">{owned.gigling.name}</span>
                          <span className="text-[12px] sm:text-[7px] shrink-0 uppercase">{owned.gigling.rarity}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {owned.gigling.faction && (
                            <span className="text-[10px] sm:text-[6px] text-ink-muted uppercase">{owned.gigling.faction}</span>
                          )}
                          {owned.gigling.elo != null && (
                            <span className="text-[10px] sm:text-[6px] text-ink-muted">ELO {owned.gigling.elo}</span>
                          )}
                        </div>
                      </button>
                    </FocusCursor>
                  );
                })}
              </div>

              <div className="flex-shrink-0 border-t border-ink-muted/40 p-3 flex flex-col gap-2">
                {joinState.kind === "error" && (
                  <div className="text-[10px] sm:text-[6px] text-ink-muted text-center">
                    {joinState.message}
                  </div>
                )}
                <div className="flex justify-center">
                  <button
                    className="w-1/2 py-2 text-[13px] sm:text-[9px] uppercase tracking-widest border disabled:opacity-30"
                    style={{
                      borderColor: joinBtnFocused ? "var(--color-highlight)" : selectedGigling ? "var(--color-ink)" : undefined,
                      color: joinBtnFocused ? "var(--color-highlight)" : selectedGigling ? "var(--color-ink)" : undefined,
                    }}
                    disabled={!selectedGigling || joinBusy}
                    onClick={() => { void handleJoin(); }}
                  >
                    {joinLabel}
                  </button>
                </div>
                <div className="flex justify-center">
                  <button
                    onClick={closeGiglingModal}
                    className="w-1/2 py-2 text-[13px] sm:text-[9px] uppercase tracking-widest border"
                    style={{
                      borderColor: backBtnFocused ? "var(--color-highlight)" : undefined,
                      color: backBtnFocused ? "var(--color-highlight)" : "var(--color-ink-muted)",
                    }}
                  >
                    BACK
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel relative">
      {/* Race list */}
      <div className="flex-shrink-0 px-3 py-2 border-b border-ink-muted">
        <div className="text-[18px] sm:text-[12px] text-highlight uppercase tracking-widest">Open Races</div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {raceListState === "loading" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
            LOADING…
          </div>
        )}
        {(raceListState === "empty" || (raceListState === "ready" && openRaces.length === 0)) && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted">
            No open races right now
          </div>
        )}
        {raceListState === "error" && (
          <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted px-4 text-center">
            Failed to load races — check connection
          </div>
        )}
        {raceListState === "ready" &&
          openRaces.map((race, i) => (
            <FocusCursor key={race.id} active={i === focusIndex}>
              <button
                className="w-full px-3 py-2 text-left"
                onClick={() => { setSelectedRace(race); play("navigate"); }}
              >
                <div className={`${i === focusIndex ? "border-2 border-highlight/70" : "border border-ink-muted/30"}`}>
                  <div className={`px-2 py-1 text-[14px] sm:text-[10px] text-ink ${i === focusIndex ? "border-b-2 border-highlight/70" : "border-b border-ink-muted/30"}`}>
                    {race.name ?? "Custom Race"}
                    {race.trackLength != null && (
                      <span className="text-ink-muted"> ({race.trackLength}m)</span>
                    )}
                  </div>
                  <div className="px-2 py-1 text-[12px] sm:text-[7px] text-ink-muted leading-snug space-y-0.5">
                    <div className="whitespace-nowrap">{race.participantCount ?? 0}/{race.fieldSize ?? "?"} players</div>
                    <div className="whitespace-nowrap">fee: <span className="text-ink">{race.entryFeeWei != null && race.entryFeeWei > 0n ? formatEth(race.entryFeeWei) : "FREE"}</span></div>
                    <div className="whitespace-nowrap">pool: <span className="text-ink">{race.poolWei != null && race.poolWei > 0n ? formatEth(race.poolWei) : "—"}</span></div>
                  </div>
                </div>
              </button>
            </FocusCursor>
          ))}
      </div>
      <div className="flex-shrink-0 border-t border-ink-muted px-3 py-2 text-[12px] sm:text-[7px] text-ink-muted text-center">
        ↑↓ MOVE · A SELECT · B BACK
      </div>
    </div>
  );
}
