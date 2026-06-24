import { describe, expect, it, beforeEach } from "vitest";
import { LocalPreferenceStore } from "../../src/lib/prefs/PreferenceStore";

// LocalPreferenceStore uses localStorage; provide a minimal stub
const store: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
Object.defineProperty(globalThis, "localStorage", { value: localStorageMock, writable: true });
Object.defineProperty(globalThis, "window", { value: globalThis, writable: true });

describe("PreferenceStore / musicMuted", () => {
  let prefs: LocalPreferenceStore;

  beforeEach(() => {
    Object.keys(store).forEach((k) => delete store[k]);
    prefs = new LocalPreferenceStore();
  });

  it("defaults musicMuted to false when storage is empty", () => {
    expect(prefs.read().sound.musicMuted).toBe(false);
  });

  it("defaults musicMuted to false on legacy blob missing the field", () => {
    store["gp.prefs"] = JSON.stringify({ theme: "gbc", sound: { muted: false, volume: 0.6 } });
    expect(prefs.read().sound.musicMuted).toBe(false);
  });

  it("defaults musicMuted to false on non-boolean value", () => {
    store["gp.prefs"] = JSON.stringify({ theme: "gbc", sound: { muted: false, musicMuted: "yes", volume: 0.6 } });
    expect(prefs.read().sound.musicMuted).toBe(false);
  });

  it("round-trips musicMuted=true through write/read", () => {
    prefs.write({ sound: { muted: false, musicMuted: true, volume: 0.6 } });
    expect(prefs.read().sound.musicMuted).toBe(true);
  });

  it("round-trips musicMuted=false through write/read", () => {
    prefs.write({ sound: { muted: false, musicMuted: false, volume: 0.8 } });
    expect(prefs.read().sound.musicMuted).toBe(false);
  });

  it("muted (SFX) semantics are unchanged", () => {
    prefs.write({ sound: { muted: true, musicMuted: false, volume: 0.5 } });
    const s = prefs.read().sound;
    expect(s.muted).toBe(true);
    expect(s.musicMuted).toBe(false);
    expect(s.volume).toBe(0.5);
  });

  it("writing musicMuted does not clobber muted or volume", () => {
    prefs.write({ sound: { muted: true, musicMuted: false, volume: 0.7 } });
    prefs.write({ sound: { muted: true, musicMuted: true, volume: 0.7 } });
    const s = prefs.read().sound;
    expect(s.muted).toBe(true);
    expect(s.musicMuted).toBe(true);
    expect(s.volume).toBe(0.7);
  });
});
