import type { WalletSession, WalletActions } from "./useWallet";

/** Scriptable test double for wallet session — no live wallet provider needed. */
export class FakeWalletSession implements WalletSession, WalletActions {
  address: string | null = null;
  status: "disconnected" | "connecting" | "connected" = "disconnected";
  chainId: number | null = null;
  isCorrectChain = false;

  connect = async () => {
    this.status = "connected";
    this.address = "0xfakeaddress";
    this.chainId = 2741;
    this.isCorrectChain = true;
  };

  disconnect = async () => {
    this.status = "disconnected";
    this.address = null;
    this.chainId = null;
    this.isCorrectChain = false;
  };

  switchToAbstract = async () => {
    this.chainId = 2741;
    this.isCorrectChain = true;
  };
}
