"use client";

import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { useLoginWithAbstract } from "@abstract-foundation/agw-react";
import { ABSTRACT_CHAIN_ID } from "../lib/chain/constants";

export interface WalletSession {
  address: string | null;
  status: "disconnected" | "connecting" | "connected";
  chainId: number | null;
  isCorrectChain: boolean;
}

export interface WalletActions {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  switchToAbstract(): Promise<void>;
}

/** Must be called from inside AbstractWalletProvider (player screens only). */
export function useWallet(): WalletSession & WalletActions {
  const { address, isConnected, status } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { login, logout } = useLoginWithAbstract();

  const walletStatus: WalletSession["status"] =
    status === "connecting" || status === "reconnecting"
      ? "connecting"
      : isConnected
        ? "connected"
        : "disconnected";

  return {
    address: address ?? null,
    status: walletStatus,
    chainId: chainId ?? null,
    isCorrectChain: chainId === ABSTRACT_CHAIN_ID,
    connect: () => Promise.resolve(login()),
    disconnect: () => Promise.resolve(logout()),
    switchToAbstract: () => Promise.resolve(switchChain({ chainId: ABSTRACT_CHAIN_ID })).then(() => undefined),
  };
}
