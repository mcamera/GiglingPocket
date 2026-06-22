"use client";

import { MENU_ENTRIES } from "../../../lib/config/menu";
import { FocusCursor } from "../FocusCursor";

interface HomeScreenProps {
  focusIndex: number;
  onSelect?: (index: number) => void;
}

export function HomeScreen({ focusIndex, onSelect }: HomeScreenProps) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-screen p-4 font-pixel">
      <div className="text-highlight text-[24px] sm:text-[18px] mb-8 text-center tracking-widest">
        GIGLINGPOCKET
      </div>

      <nav className="space-y-4 w-full max-w-[200px] sm:max-w-[160px]" aria-label="Main menu">
        {MENU_ENTRIES.map((entry, i) => (
          <FocusCursor key={entry.id} active={i === focusIndex}>
            <button
              className="w-full text-left text-[14px] sm:text-[10px] pl-4 py-1 uppercase tracking-wider"
              role="menuitem"
              aria-current={i === focusIndex ? true : undefined}
              onClick={() => onSelect?.(i)}
            >
              {entry.label}
              {entry.state === "coming-soon" && (
                <span className="text-ink-muted text-[12px] sm:text-[7px] ml-2">SOON</span>
              )}
            </button>
          </FocusCursor>
        ))}
      </nav>

      <div className="absolute bottom-3 text-ink-muted text-[12px] sm:text-[7px] text-center">
        ↑↓ MOVE &nbsp; A SELECT
      </div>
    </div>
  );
}
