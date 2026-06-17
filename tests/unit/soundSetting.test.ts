import { describe, expect, it, beforeEach } from "vitest";
import { FakeSoundEngine } from "../../src/lib/sound/FakeSoundEngine";

describe("SoundSetting / gain", () => {
  let engine: FakeSoundEngine;

  beforeEach(() => {
    engine = new FakeSoundEngine();
  });

  it("setGain records muted=false and volume", () => {
    engine.setGain(false, 0.8);
    expect(engine.gainHistory).toHaveLength(1);
    expect(engine.gainHistory[0]).toEqual({ muted: false, volume: 0.8 });
  });

  it("setGain records muted=true", () => {
    engine.setGain(true, 0.6);
    expect(engine.gainHistory[0]).toEqual({ muted: true, volume: 0.6 });
  });

  it("muted is independent of volume — both are stored as-is", () => {
    engine.setGain(true, 0.9);
    engine.setGain(false, 0.9);
    expect(engine.gainHistory[0].muted).toBe(true);
    expect(engine.gainHistory[1].muted).toBe(false);
    expect(engine.gainHistory[0].volume).toBe(0.9);
  });

  it("play before unlock is silent (not recorded)", async () => {
    engine.play("navigate");
    expect(engine.plays).toHaveLength(0);
  });

  it("play after unlock is recorded", async () => {
    await engine.unlock();
    engine.play("navigate");
    expect(engine.plays).toContain("navigate");
  });

  it("isUnlocked is false before unlock()", () => {
    expect(engine.isUnlocked).toBe(false);
  });

  it("isUnlocked is true after unlock()", async () => {
    await engine.unlock();
    expect(engine.isUnlocked).toBe(true);
  });

  it("reset clears play history and re-locks", async () => {
    await engine.unlock();
    engine.play("boot");
    engine.reset();
    expect(engine.plays).toHaveLength(0);
    expect(engine.isUnlocked).toBe(false);
  });
});
