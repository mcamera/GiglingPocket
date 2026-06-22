"use client";

import { FocusCursor } from "../FocusCursor";
import type { ThemeId } from "../../../lib/theme/theme";

interface SoundState {
  muted: boolean;
  volume: number;
}

interface SettingsScreenProps {
  focusIndex: number;
  theme: ThemeId;
  sound: SoundState;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onVolumeUp: () => void;
  onVolumeDown: () => void;
}

const SETTINGS_ITEMS = ["THEME", "MUTE", "VOLUME"] as const;

const THEME_LABELS: Record<ThemeId, string> = {
  gbc: "GBC",
  "16bit": "16-BIT",
  dmg: "DMG",
};

export function SettingsScreen({
  focusIndex,
  theme,
  sound,
  onToggleTheme,
  onToggleMute,
  onVolumeUp,
  onVolumeDown,
}: SettingsScreenProps) {
  const volumeBars = Math.round(sound.volume * 8);

  const handleA = () => {
    switch (focusIndex) {
      case 0:
        onToggleTheme();
        break;
      case 1:
        onToggleMute();
        break;
      case 2:
        onVolumeUp();
        break;
    }
  };

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center bg-screen p-4 font-pixel"
      onKeyDown={(e) => e.key === "Enter" && handleA()}
    >
      <div className="text-highlight text-[24px] sm:text-[18px] mb-6 tracking-widest">SETTINGS</div>

      <div className="space-y-4 w-full max-w-[240px] mx-auto">
        {/* Theme */}
        <FocusCursor active={focusIndex === 0}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">THEME</span>
            <span
              className="w-[120px] text-left text-highlight cursor-pointer"
              onClick={onToggleTheme}
            >
              {THEME_LABELS[theme]}
            </span>
          </div>
        </FocusCursor>

        {/* Mute */}
        <FocusCursor active={focusIndex === 1}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">MUTE</span>
            <span
              className="w-[120px] text-left text-highlight cursor-pointer"
              onClick={onToggleMute}
            >
              {sound.muted ? "ON" : "OFF"}
            </span>
          </div>
        </FocusCursor>

        {/* Volume */}
        <FocusCursor active={focusIndex === 2}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">VOL</span>
            <div className="w-[120px] flex items-center gap-2">
              <span
                className="text-ink-muted cursor-pointer text-[15px] sm:text-[12px] flex-shrink-0 leading-none"
                onClick={onVolumeDown}
              >
                ◀
              </span>
              <span className="text-highlight flex-1 text-center whitespace-nowrap tracking-tighter leading-none">
                {"█".repeat(volumeBars)}{"░".repeat(8 - volumeBars)}
              </span>
              <span
                className="text-ink-muted cursor-pointer text-[15px] sm:text-[12px] flex-shrink-0 leading-none"
                onClick={onVolumeUp}
              >
                ▶
              </span>
            </div>
          </div>
        </FocusCursor>
      </div>

      <div className="absolute bottom-3 text-ink-muted text-[12px] sm:text-[7px] text-center">
        ↑↓ MOVE &nbsp; A SELECT &nbsp; B BACK
      </div>
    </div>
  );
}

export { SETTINGS_ITEMS };
