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
      <div className="text-highlight text-[14px] sm:text-[10px] mb-6 tracking-widest">SETTINGS</div>

      <div className="space-y-4 w-full max-w-[220px] sm:max-w-[180px]">
        {/* Theme */}
        <FocusCursor active={focusIndex === 0}>
          <div className="flex justify-between items-center pl-4 text-[10px] sm:text-[7px]">
            <span>THEME</span>
            <span
              className="text-highlight cursor-pointer"
              onClick={onToggleTheme}
            >
              {THEME_LABELS[theme]}
            </span>
          </div>
        </FocusCursor>

        {/* Mute */}
        <FocusCursor active={focusIndex === 1}>
          <div className="flex justify-between items-center pl-4 text-[10px] sm:text-[7px]">
            <span>MUTE</span>
            <span
              className="text-highlight cursor-pointer"
              onClick={onToggleMute}
            >
              {sound.muted ? "ON" : "OFF"}
            </span>
          </div>
        </FocusCursor>

        {/* Volume */}
        <FocusCursor active={focusIndex === 2}>
          <div className="flex justify-between items-center pl-4 text-[10px] sm:text-[7px]">
            <span>VOL</span>
            <div className="flex items-center gap-1">
              <span
                className="text-ink-muted cursor-pointer text-[12px] sm:text-[9px]"
                onClick={onVolumeDown}
              >
                ◀
              </span>
              <span className="text-highlight text-[9px] sm:text-[6px] w-8 sm:w-8 text-center">
                {"█".repeat(volumeBars)}{"░".repeat(8 - volumeBars)}
              </span>
              <span
                className="text-ink-muted cursor-pointer text-[12px] sm:text-[9px]"
                onClick={onVolumeUp}
              >
                ▶
              </span>
            </div>
          </div>
        </FocusCursor>
      </div>

      <div className="absolute bottom-3 text-ink-muted text-[9px] sm:text-[6px] text-center">
        ↑↓ MOVE &nbsp; A SELECT &nbsp; B BACK
      </div>
    </div>
  );
}

export { SETTINGS_ITEMS };
