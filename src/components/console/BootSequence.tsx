"use client";

import { useEffect, useState, useRef } from "react";

interface BootSequenceProps {
  onComplete: () => void;
  playSfx: (id: "boot") => void;
  reducedMotion?: boolean;
}

const BOOT_LINES = [
  "GIGLINGPOCKET OS v1.0",
  "Initializing...",
  "Loading assets...",
  "Ready!",
];

const BOOT_DURATION_MS = 2800;
const FAST_BOOT_MS = 800;

export function BootSequence({ onComplete, playSfx, reducedMotion }: BootSequenceProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [dots, setDots] = useState("");
  const completedRef = useRef(false);

  useEffect(() => {
    playSfx("boot");
  }, [playSfx]);

  useEffect(() => {
    const duration = reducedMotion ? FAST_BOOT_MS : BOOT_DURATION_MS;

    if (reducedMotion) {
      const t = setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
      }, duration);
      return () => clearTimeout(t);
    }

    // Animate lines
    const lineInterval = setInterval(() => {
      setLineIndex((i) => {
        if (i >= BOOT_LINES.length - 1) {
          clearInterval(lineInterval);
          return i;
        }
        return i + 1;
      });
    }, duration / BOOT_LINES.length);

    // Dot animation
    const dotInterval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."));
    }, 300);

    // Complete after full duration
    const completeTimer = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, duration);

    return () => {
      clearInterval(lineInterval);
      clearInterval(dotInterval);
      clearTimeout(completeTimer);
    };
  }, [onComplete, reducedMotion, playSfx]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-screen p-4 font-pixel">
      <div className="text-highlight text-[18px] sm:text-xs mb-6 text-center leading-relaxed">
        GIGLINGPOCKET
      </div>
      {reducedMotion ? (
        <div className="text-ink-muted text-[13px] sm:text-[10px]">Starting{dots}</div>
      ) : (
        <div className="space-y-2 text-left w-full max-w-[220px] sm:max-w-[180px]">
          {BOOT_LINES.slice(0, lineIndex + 1).map((line, i) => (
            <div
              key={i}
              className={`text-[13px] sm:text-[9px] ${i === lineIndex ? "text-ink" : "text-ink-muted"}`}
            >
              {line}
              {i === lineIndex && i < BOOT_LINES.length - 1 ? dots : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
