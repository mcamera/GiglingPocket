"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { RefObject } from "react";
import { AbstractWalletProvider, useAbstractClient } from "@abstract-foundation/agw-react";
import { usePublicClient } from "wagmi";
import { abstract } from "viem/chains";
import { useWallet } from "../../hooks/useWallet";
import { TxStatusProvider } from "../../lib/chain/TxStatusContext";
import { ViemPetRacingClient } from "../../lib/chain/ViemPetRacingClient";
import { PlayerMenuScreen } from "./screens/PlayerMenuScreen";
import { MyGiglingsScreen } from "./screens/MyGiglingsScreen";
import { JoinRaceScreen } from "./screens/JoinRaceScreen";
import { ClaimsScreen } from "./screens/ClaimsScreen";
import { LiveRaceScreen } from "./screens/LiveRaceScreen";
import { RaceListScreen } from "./screens/RaceListScreen";
import type { ScreenId } from "../../lib/nav/intents";
import type { RacingApiClient } from "../../lib/racing/RacingApiClient";
import type { RaceSocket } from "../../lib/racing/RaceSocket";
import type { SfxId } from "../../lib/sound/SoundEngine";

export interface PlayerSectionProps {
  screen: ScreenId;
  focusIndex: number;
  play: (id: SfxId) => void;
  apiClient: RacingApiClient;
  socket: RaceSocket;
  onNavigateToLiveRace: (raceId: string, petId: string) => void;
  onFocusCountChange: (count: number, resetIndex?: number) => void;
  onRaceIdsChange?: (ids: string[]) => void;
  onSelectMenuItem?: (index: number) => void;
  joinRaceActionRef?: RefObject<(() => void) | null>;
  joinRaceCloseRef?: RefObject<(() => void) | null>;
  joinRaceNavRef?: RefObject<((intent: "Up" | "Down") => void) | null>;
  liveRaceNavRef?: RefObject<((intent: "Up" | "Down") => void) | null>;
  liveRaceHudRef?: RefObject<(() => void) | null>;
  /** Set when navigating to live-race from the player path (join-race). */
  selectedRaceId?: string | null;
  selectedPetId?: string | null;
  onBack?: () => void;
  onPhaseChange?: (phase: "menu" | "racing" | "standings") => void;
}

/**
 * Lazy-loaded wallet boundary — only mounts the AbstractWalletProvider when a player
 * screen is active. Spectator and boot paths never instantiate this component.
 */
export function PlayerSection(props: PlayerSectionProps) {
  return (
    <AbstractWalletProvider chain={abstract}>
      <TxStatusProvider>
        <PlayerSectionInner {...props} />
      </TxStatusProvider>
    </AbstractWalletProvider>
  );
}

function PlayerSectionInner({
  screen,
  focusIndex,
  play,
  apiClient,
  socket,
  onNavigateToLiveRace,
  onFocusCountChange,
  onRaceIdsChange,
  onSelectMenuItem,
  joinRaceActionRef,
  joinRaceCloseRef,
  joinRaceNavRef,
  liveRaceNavRef,
  liveRaceHudRef,
  selectedRaceId,
  selectedPetId,
  onBack,
  onPhaseChange,
}: PlayerSectionProps) {
  const { address, connect, disconnect } = useWallet();
  const publicClient = usePublicClient();
  const { data: abstractClient } = useAbstractClient();

  const chainClient = useMemo(
    () =>
      publicClient && abstractClient
        ? new ViemPetRacingClient(publicClient, abstractClient)
        : null,
    [publicClient, abstractClient],
  );

  // Leave-race state — kept here so chainClient is in scope
  const [leaveState, setLeaveState] = useState<"idle" | "pending" | "error">("idle");
  const [leaveError, setLeaveError] = useState<string | null>(null);
  // Read-only pre-check: is leaving currently allowed? (null = not yet checked)
  const [leaveAllowed, setLeaveAllowed] = useState<{ ok: boolean; reason?: string } | null>(null);

  // Poll leave eligibility while on the live-race screen as a joined player, so the
  // LEAVE RACE button reflects the contract's leave-cooldown without the user clicking.
  useEffect(() => {
    if (screen !== "live-race" || !chainClient || !selectedRaceId || !selectedPetId || !address) {
      return;
    }
    let cancelled = false;
    const check = async () => {
      try {
        const res = await chainClient.canLeaveRace({ raceId: selectedRaceId, petId: selectedPetId, account: address });
        if (!cancelled) setLeaveAllowed(res);
      } catch {
        /* ignore — keep previous state */
      }
    };
    void check();
    const interval = setInterval(check, 12_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [screen, chainClient, selectedRaceId, selectedPetId, address]);

  const handleLeaveRace = useCallback(async () => {
    if (!chainClient || !selectedRaceId || !selectedPetId || !address) return;
    setLeaveState("pending");
    setLeaveError(null);
    try {
      // leaveRace simulates first and throws a decoded revert label on failure.
      await chainClient.leaveRace({ raceId: selectedRaceId, petId: selectedPetId, account: address });
      setLeaveState("idle");
      onBack?.();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      // The decoded label comes through as the first line; fall back to a Reason: match.
      const reasonMatch = raw.match(/Reason:\s*([^\n]+)/);
      const shortMsg = reasonMatch
        ? reasonMatch[1].trim()
        : raw.split("\n")[0].slice(0, 140);
      setLeaveState("error");
      setLeaveError(shortMsg);
    }
  }, [chainClient, selectedRaceId, selectedPetId, address, onBack]);

  switch (screen) {
    case "player-menu":
      return (
        <PlayerMenuScreen
          focusIndex={focusIndex}
          chainClient={chainClient!}
          apiClient={apiClient}
          onConnect={connect}
          onDisconnect={disconnect}
          onSelect={onSelectMenuItem}
        />
      );

    case "my-giglings":
      return (
        <MyGiglingsScreen
          focusIndex={focusIndex}
          address={address}
          chainClient={chainClient}
          apiClient={apiClient}
          onFocusCountChange={onFocusCountChange}
        />
      );

    case "join-race":
      return (
        <JoinRaceScreen
          focusIndex={focusIndex}
          address={address}
          chainClient={chainClient}
          apiClient={apiClient}
          socket={socket}
          play={play}
          onJoinSuccess={onNavigateToLiveRace}
          onFocusCountChange={onFocusCountChange}
          actionRef={joinRaceActionRef}
          closeRef={joinRaceCloseRef}
          navRef={joinRaceNavRef}
          onPhaseChange={onPhaseChange}
        />
      );

    case "my-replays":
      return (
        <RaceListScreen
          focusIndex={focusIndex}
          apiClient={apiClient}
          socket={socket}
          mode="replays"
          walletAddress={address}
          onSelectRace={(raceId) => onNavigateToLiveRace(raceId, "")}
          onFocusCountChange={onFocusCountChange}
          onRaceIdsChange={onRaceIdsChange}
        />
      );

    case "claims":
      return (
        <ClaimsScreen
          focusIndex={focusIndex}
          address={address}
          chainClient={chainClient}
          apiClient={apiClient}
          onFocusCountChange={onFocusCountChange}
        />
      );

    case "live-race":
      return (
        <LiveRaceScreen
          raceId={selectedRaceId ?? ""}
          apiClient={apiClient}
          socket={socket}
          playSfx={play}
          playerPetId={selectedPetId ?? null}
          onLeaveRace={selectedPetId ? handleLeaveRace : undefined}
          leaveState={leaveState}
          leaveError={leaveError}
          leaveDisabledReason={leaveAllowed && !leaveAllowed.ok ? (leaveAllowed.reason ?? "Can't leave right now") : null}
          onBack={onBack}
          liveRaceNavRef={liveRaceNavRef}
          liveRaceHudRef={liveRaceHudRef}
          onPhaseChange={onPhaseChange}
        />
      );

    default:
      return <LoadingScreen />;
  }
}

function LoadingScreen() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-screen font-pixel">
      <span className="text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
        LOADING…
      </span>
    </div>
  );
}
