import type { PreferenceStore, StoredPrefs } from "./PreferenceStore";

const DEFAULTS: StoredPrefs = {
  theme: "16bit",
  sound: { muted: false, volume: 0.6 },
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
