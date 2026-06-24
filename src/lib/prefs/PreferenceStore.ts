export interface StoredPrefs {
  theme: "gbc" | "16bit" | "dmg";
  sound: { muted: boolean; musicMuted: boolean; volume: number; musicVolume: number };
}

export interface PreferenceStore {
  /** Returns persisted prefs or defaults; never throws on bad/missing data. */
  read(): StoredPrefs;
  /** Persists a partial update, merged over current. */
  write(patch: Partial<StoredPrefs>): void;
}

const DEFAULTS: StoredPrefs = {
  theme: "gbc",
  sound: { muted: false, musicMuted: false, volume: 0.5, musicVolume: 0.35 },
};

const STORAGE_KEY = "gp.prefs";

function clampVolume(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  if (!isFinite(n)) return DEFAULTS.sound.volume;
  return Math.min(1, Math.max(0, n));
}

function parsePrefs(raw: string): StoredPrefs {
  const parsed = JSON.parse(raw);
  const theme =
    parsed?.theme === "gbc" || parsed?.theme === "dmg" || parsed?.theme === "16bit"
      ? parsed.theme
      : DEFAULTS.theme;
  const muted =
    typeof parsed?.sound?.muted === "boolean" ? parsed.sound.muted : DEFAULTS.sound.muted;
  const musicMuted =
    typeof parsed?.sound?.musicMuted === "boolean" ? parsed.sound.musicMuted : DEFAULTS.sound.musicMuted;
  const volume =
    parsed?.sound?.volume !== undefined ? clampVolume(parsed.sound.volume) : DEFAULTS.sound.volume;
  const musicVolume =
    parsed?.sound?.musicVolume !== undefined ? clampVolume(parsed.sound.musicVolume) : DEFAULTS.sound.musicVolume;
  return { theme, sound: { muted, musicMuted, volume, musicVolume } };
}

export class LocalPreferenceStore implements PreferenceStore {
  read(): StoredPrefs {
    try {
      if (typeof window === "undefined") return { ...DEFAULTS, sound: { ...DEFAULTS.sound } };
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS, sound: { ...DEFAULTS.sound } };
      return parsePrefs(raw);
    } catch {
      return { ...DEFAULTS, sound: { ...DEFAULTS.sound } };
    }
  }


  write(patch: Partial<StoredPrefs>): void {
    if (typeof window === "undefined") return;
    try {
      const current = this.read();
      const next: StoredPrefs = {
        theme: patch.theme ?? current.theme,
        sound: patch.sound ?? current.sound,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage unavailable (private mode, quota) — silently ignore
    }
  }
}
