"use client";

import { createContext, useContext, useState, useCallback } from "react";
import type { ReactNode } from "react";

export type TxState =
  | { kind: "idle" }
  | { kind: "validating" }
  | { kind: "submitting" }
  | { kind: "pending"; hash: string }
  | { kind: "success"; hash: string }
  | { kind: "error"; message: string };

interface TxStatusContextValue {
  txState: TxState;
  setTxState: (state: TxState) => void;
  reset: () => void;
}

const TxStatusContext = createContext<TxStatusContextValue | null>(null);

export function TxStatusProvider({ children }: { children: ReactNode }) {
  const [txState, setTxStateRaw] = useState<TxState>({ kind: "idle" });

  const setTxState = useCallback((state: TxState) => setTxStateRaw(state), []);
  const reset = useCallback(() => setTxStateRaw({ kind: "idle" }), []);

  return (
    <TxStatusContext value={{ txState, setTxState, reset }}>
      {children}
    </TxStatusContext>
  );
}

export function useTxStatus(): TxStatusContextValue {
  const ctx = useContext(TxStatusContext);
  if (!ctx) throw new Error("useTxStatus must be used inside TxStatusProvider");
  return ctx;
}
