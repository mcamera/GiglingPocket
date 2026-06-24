import type { PreferenceStore, StoredPrefs } from "./PreferenceStore";

const DEFAULTS: StoredPrefs = {
  theme: "gbc",
  sound: { muted: false, musicMuted: false, volume: 0.5, musicVolume: 0.35 },
};

export class FakePreferenceStore implements PreferenceStore {
  private store: StoredPrefs = { ...DEFAULTS, sound: { ...DEFAULTS.sound } };

  read(): StoredPrefs {
    return { ...this.store, sound: { ...this.store.sound } };
  }

  write(patch: Partial<StoredPrefs>): void {
    this.store = {
      theme: patch.theme ?? this.store.theme,
      sound: patch.sound ?? this.store.sound,
    };
  }

  reset(): void {
    this.store = { ...DEFAULTS, sound: { ...DEFAULTS.sound } };
  }
}
