"use client";

import { FocusCursor } from "../FocusCursor";

const SPECTATOR_ENTRIES = [
  { id: "races", label: "Live Races", hint: "Watch live races" },
  { id: "replays", label: "Replays", hint: "Watch finished races" },
  { id: "roster", label: "Roster", hint: "Look up giglings" },
  { id: "leaderboard", label: "Leaderboard", hint: "ELO rankings" },
] as const;

interface SpectatorMenuScreenProps {
  focusIndex: number;
  onSelect?: (index: number) => void;
}

export function SpectatorMenuScreen({ focusIndex, onSelect }: SpectatorMenuScreenProps) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-screen p-4 font-pixel">
      <div className="text-highlight text-[26px] sm:text-[18px] mb-2 tracking-widest uppercase">
        Spectator
      </div>
      <div className="text-ink-muted text-[12px] sm:text-[7px] mb-3">
        No wallet required
      </div>

      <nav className="space-y-2 w-full max-w-[200px] sm:max-w-[160px]" aria-label="Spectator menu">
        {SPECTATOR_ENTRIES.map((entry, i) => (
          <FocusCursor key={entry.id} active={i === focusIndex}>
            <button
              className="w-full text-left text-[14px] sm:text-[10px] pl-4 py-1 uppercase tracking-wider"
              role="menuitem"
              aria-current={i === focusIndex ? true : undefined}
              onClick={() => onSelect?.(i)}
            >
              {entry.label}
              <div className="text-ink-muted text-[12px] sm:text-[7px] lowercase tracking-normal mt-0.5">
                {entry.hint}
              </div>
            </button>
          </FocusCursor>
        ))}
      </nav>

      <div className="absolute bottom-3 text-ink-muted text-[12px] sm:text-[7px] text-center">
        ↑↓ MOVE &nbsp; A SELECT &nbsp; B BACK
      </div>
    </div>
  );
}
