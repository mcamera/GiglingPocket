import { describe, expect, it, beforeEach, vi, afterEach } from "vitest";
import { FakePreferenceStore } from "../../src/lib/prefs/FakePreferenceStore";
import { LocalPreferenceStore } from "../../src/lib/prefs/PreferenceStore";

describe("FakePreferenceStore", () => {
  let store: FakePreferenceStore;

  beforeEach(() => {
    store = new FakePreferenceStore();
  });

  it("returns defaults on fresh store", () => {
    const prefs = store.read();
    expect(prefs.theme).toBe("gbc");
    expect(prefs.sound.muted).toBe(false);
    expect(prefs.sound.volume).toBe(0.5);
  });

  it("write persists theme", () => {
    store.write({ theme: "dmg" });
    expect(store.read().theme).toBe("dmg");
  });

  it("write merges partial update — sound unchanged on theme write", () => {
    store.write({ sound: { muted: true, volume: 0.3 } });
    store.write({ theme: "dmg" });
    expect(store.read().sound.muted).toBe(true);
    expect(store.read().sound.volume).toBe(0.3);
  });

  it("write persists sound settings", () => {
    store.write({ sound: { muted: true, volume: 0.2 } });
    const prefs = store.read();
    expect(prefs.sound.muted).toBe(true);
    expect(prefs.sound.volume).toBe(0.2);
  });

  it("reset restores defaults", () => {
    store.write({ theme: "dmg", sound: { muted: true, volume: 0.1 } });
    store.reset();
    const prefs = store.read();
    expect(prefs.theme).toBe("gbc");
    expect(prefs.sound.muted).toBe(false);
  });

  it("read returns a copy — mutation does not affect store", () => {
    const prefs = store.read();
    prefs.theme = "dmg";
    expect(store.read().theme).toBe("gbc");
  });
});

// In-memory localStorage stub — avoids jsdom/Node environment dependency
function makeLocalStorageStub() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => { data.clear(); },
    get length() { return data.size; },
    key: (index: number) => [...data.keys()][index] ?? null,
  };
}

describe("LocalPreferenceStore (mocked localStorage)", () => {
  let store: LocalPreferenceStore;
  let fakeStorage: ReturnType<typeof makeLocalStorageStub>;

  beforeEach(() => {
    fakeStorage = makeLocalStorageStub();
    vi.stubGlobal("localStorage", fakeStorage);
    store = new LocalPreferenceStore();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns defaults when localStorage is empty", () => {
    const prefs = store.read();
    expect(prefs.theme).toBe("gbc");
    expect(prefs.sound.muted).toBe(false);
    expect(prefs.sound.volume).toBe(0.5);
  });

  it("write + read roundtrip", () => {
    store.write({ theme: "dmg", sound: { muted: true, volume: 0.4 } });
    const prefs = store.read();
    expect(prefs.theme).toBe("dmg");
    expect(prefs.sound.muted).toBe(true);
    expect(prefs.sound.volume).toBe(0.4);
  });

  it("corrupt JSON falls back to defaults", () => {
    fakeStorage.setItem("gp.prefs", "not-json{{{");
    const prefs = store.read();
    expect(prefs.theme).toBe("gbc");
  });

  it("out-of-range volume is clamped to [0,1]", () => {
    fakeStorage.setItem("gp.prefs", JSON.stringify({ theme: "16bit", sound: { muted: false, volume: 5 } }));
    const prefs = store.read();
    expect(prefs.sound.volume).toBe(1);
  });

  it("partial write merges over current", () => {
    store.write({ theme: "dmg" });
    store.write({ sound: { muted: true, volume: 0.5 } });
    expect(store.read().theme).toBe("dmg");
    expect(store.read().sound.muted).toBe(true);
  });

  it("parser accepts gbc as a stored value", () => {
    store.write({ theme: "gbc" });
    expect(store.read().theme).toBe("gbc");
  });

  it("preserves a previously stored 16bit/dmg choice (no forced migration to gbc)", () => {
    fakeStorage.setItem("gp.prefs", JSON.stringify({ theme: "16bit", sound: { muted: false, volume: 0.6 } }));
    expect(store.read().theme).toBe("16bit");
    fakeStorage.setItem("gp.prefs", JSON.stringify({ theme: "dmg", sound: { muted: false, volume: 0.6 } }));
    expect(store.read().theme).toBe("dmg");
  });

  it("unknown stored theme falls back to the gbc default", () => {
    fakeStorage.setItem("gp.prefs", JSON.stringify({ theme: "snes", sound: { muted: false, volume: 0.6 } }));
    expect(store.read().theme).toBe("gbc");
  });
});
