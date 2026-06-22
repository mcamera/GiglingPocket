"use client";

import { useEffect, useState, useRef } from "react";

interface BootSequenceProps {
  onComplete: () => void;
  playSfx: (id: "boot") => void;
  reducedMotion?: boolean;
}

const BOOT_LINES = [
  "BOOT ROM v1.0",
  "CPU ............. OK",
  "RAM 64K ......... OK",
  "VIDEO 256C ...... OK",
  "AUDIO ........... OK",
  "LOADING ASSETS .. OK",
  "GIGAVERSE LINK .. OK",
  "READY!",
];

const BOOT_DURATION_MS = 2200;
const FAST_BOOT_MS = 700;
const PROGRESS_TICK_MS = 70;
const BLINK_MS = 280;
const BAR_SEGMENTS = 16;

export function BootSequence({ onComplete, playSfx, reducedMotion }: BootSequenceProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [blink, setBlink] = useState(true);
  const completedRef = useRef(false);

  useEffect(() => {
    playSfx("boot");
  }, [playSfx]);

  useEffect(() => {
    const duration = reducedMotion ? FAST_BOOT_MS : BOOT_DURATION_MS;

    const complete = () => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    };

    if (reducedMotion) {
      const t = setTimeout(complete, duration);
      return () => clearTimeout(t);
    }

    // Lines reveal top-to-bottom
    const lineInterval = setInterval(() => {
      setLineIndex((i) => (i >= BOOT_LINES.length - 1 ? i : i + 1));
    }, duration / BOOT_LINES.length);

    // Smooth progress bar fill
    const progressInterval = setInterval(() => {
      setProgress((p) => Math.min(1, p + PROGRESS_TICK_MS / duration));
    }, PROGRESS_TICK_MS);

    // Blinking cursor on the active line
    const blinkInterval = setInterval(() => setBlink((b) => !b), BLINK_MS);

    const completeTimer = setTimeout(complete, duration);

    return () => {
      clearInterval(lineInterval);
      clearInterval(progressInterval);
      clearInterval(blinkInterval);
      clearTimeout(completeTimer);
    };
  }, [onComplete, reducedMotion]);

  if (reducedMotion) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-screen p-4 font-pixel">
        <div className="text-ink-muted text-[13px] sm:text-[10px]">Starting…</div>
      </div>
    );
  }

  const filled = Math.round(progress * BAR_SEGMENTS);

  return (
    <div className="w-full h-full flex flex-col bg-screen p-4 font-pixel">
      {/* Terminal log — fills from the top downward */}
      <div className="flex-1 space-y-1 text-left">
        {BOOT_LINES.slice(0, lineIndex + 1).map((line, i) => {
          const isActive = i === lineIndex;
          const isDone = line.includes("OK") || line.includes("READY");
          return (
            <div
              key={i}
              className={`text-[13px] sm:text-[9px] leading-tight ${isActive ? "text-ink" : "text-ink-muted"}`}
            >
              {line}
              {isDone && !isActive && <span className="text-highlight"> ✓</span>}
              {isActive && <span className={blink ? "opacity-100" : "opacity-0"}>▌</span>}
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="mt-2">
        <div className="flex items-center justify-between text-[12px] sm:text-[8px] text-ink-muted mb-1">
          <span>LOADING</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
        <div className="text-highlight text-[12px] sm:text-[9px] tracking-tighter whitespace-nowrap leading-none">
          {"█".repeat(filled)}
          <span className="text-ink-muted">{"░".repeat(BAR_SEGMENTS - filled)}</span>
        </div>
      </div>
    </div>
  );
}
