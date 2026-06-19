"use client";

import { useMemo } from "react";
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
  onNavigateToLiveRace: (raceId: string) => void;
  onFocusCountChange: (count: number) => void;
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

  switch (screen) {
    case "player-menu":
      return (
        <PlayerMenuScreen
          focusIndex={focusIndex}
          chainClient={chainClient!}
          apiClient={apiClient}
          onConnect={connect}
          onDisconnect={disconnect}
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

    default:
      return <LoadingScreen />;
  }
}

function LoadingScreen() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-screen font-pixel">
      <span className="text-[9px] sm:text-[6px] text-ink-muted motion-safe:animate-pulse">
        LOADING…
      </span>
    </div>
  );
}
