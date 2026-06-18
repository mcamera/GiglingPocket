"use client";

import { useEffect, useCallback, useRef } from "react";
import type { InputIntent } from "../lib/nav/intents";

type ButtonKey = "up" | "down" | "left" | "right" | "a" | "b" | "start" | "select";

const KEY_MAP: Record<string, InputIntent> = {
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  Enter: "A",
  " ": "A",
  Escape: "B",
  KeyW: "Up",
  KeyS: "Down",
  KeyA: "Left",
  KeyD: "Right",
};

export function useConsoleInput(
  onIntent: (intent: InputIntent) => void,
  onFirstIntent?: () => void
) {
  const hasUnlocked = useRef(false);
  const onIntentRef = useRef(onIntent);
  const onFirstIntentRef = useRef(onFirstIntent);

  useEffect(() => {
    onIntentRef.current = onIntent;
    onFirstIntentRef.current = onFirstIntent;
  });

  const dispatch = useCallback((intent: InputIntent) => {
    if (!hasUnlocked.current) {
      hasUnlocked.current = true;
      onFirstIntentRef.current?.();
    }
    onIntentRef.current(intent);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const intent = KEY_MAP[e.key] ?? KEY_MAP[e.code];
      if (!intent) return;
      e.preventDefault();
      dispatch(intent);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dispatch]);

  const buttonHandlers: Record<ButtonKey, () => void> = {
    up: () => dispatch("Up"),
    down: () => dispatch("Down"),
    left: () => dispatch("Left"),
    right: () => dispatch("Right"),
    a: () => dispatch("A"),
    b: () => dispatch("B"),
    start: () => dispatch("Start"),
    select: () => dispatch("Select"),
  };

  return { buttonHandlers };
}
