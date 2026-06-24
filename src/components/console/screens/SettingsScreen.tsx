"use client";

import { FocusCursor } from "../FocusCursor";
import type { ThemeId } from "../../../lib/theme/theme";

interface SoundState {
  muted: boolean;
  musicMuted: boolean;
  volume: number;
  musicVolume: number;
}

interface SettingsScreenProps {
  focusIndex: number;
  theme: ThemeId;
  sound: SoundState;
  onToggleTheme: () => void;
  onToggleMusicMute: () => void;
  onMusicVolumeUp: () => void;
  onMusicVolumeDown: () => void;
  onToggleMute: () => void;
  onVolumeUp: () => void;
  onVolumeDown: () => void;
}

const SETTINGS_ITEMS = ["THEME", "MUSIC", "M.VOL", "SFX", "S.VOL"] as const;

const THEME_LABELS: Record<ThemeId, string> = {
  gbc: "GBC",
  "16bit": "16-BIT",
  dmg: "DMG",
};

function VolBar({ value, onDown, onUp }: { value: number; onDown: () => void; onUp: () => void }) {
  const bars = Math.round(value * 8);
  return (
    <div className="w-[120px] flex items-center justify-center gap-1">
      <span
        className="text-ink-muted cursor-pointer text-[15px] sm:text-[12px] flex-shrink-0 leading-none"
        onClick={onDown}
      >◀</span>
      <span className="text-highlight whitespace-nowrap tracking-tighter leading-none">
        {"█".repeat(bars)}{"░".repeat(8 - bars)}
      </span>
      <span
        className="text-ink-muted cursor-pointer text-[15px] sm:text-[12px] flex-shrink-0 leading-none"
        onClick={onUp}
      >▶</span>
    </div>
  );
}

export function SettingsScreen({
  focusIndex,
  theme,
  sound,
  onToggleTheme,
  onToggleMusicMute,
  onMusicVolumeUp,
  onMusicVolumeDown,
  onToggleMute,
  onVolumeUp,
  onVolumeDown,
}: SettingsScreenProps) {
  const handleA = () => {
    switch (focusIndex) {
      case 0: onToggleTheme(); break;
      case 1: onToggleMusicMute(); break;
      case 2: onMusicVolumeUp(); break;
      case 3: onToggleMute(); break;
      case 4: onVolumeUp(); break;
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
            <span className="w-[120px] text-left text-highlight cursor-pointer" onClick={onToggleTheme}>
              {THEME_LABELS[theme]}
            </span>
          </div>
        </FocusCursor>

        {/* Music mute */}
        <FocusCursor active={focusIndex === 1}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">MUSIC</span>
            <span className="w-[120px] text-left text-highlight cursor-pointer" onClick={onToggleMusicMute}>
              {sound.musicMuted ? "OFF" : "ON"}
            </span>
          </div>
        </FocusCursor>

        {/* Music volume */}
        <FocusCursor active={focusIndex === 2}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">M.VOL</span>
            <VolBar value={sound.musicVolume} onDown={onMusicVolumeDown} onUp={onMusicVolumeUp} />
          </div>
        </FocusCursor>

        {/* SFX mute */}
        <FocusCursor active={focusIndex === 3}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">SFX</span>
            <span className="w-[120px] text-left text-highlight cursor-pointer" onClick={onToggleMute}>
              {sound.muted ? "OFF" : "ON"}
            </span>
          </div>
        </FocusCursor>

        {/* SFX volume */}
        <FocusCursor active={focusIndex === 4}>
          <div className="flex items-center justify-center gap-3 text-[13px] sm:text-[9px]">
            <span className="w-[56px] text-right">S.VOL</span>
            <VolBar value={sound.volume} onDown={onVolumeDown} onUp={onVolumeUp} />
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
