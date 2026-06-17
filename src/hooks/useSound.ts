"use client";

import { useEffect, useRef, useCallback } from "react";
import { WebAudioSoundEngine } from "../lib/sound/SoundEngine";
import type { SfxId } from "../lib/sound/SoundEngine";
import type { PreferenceStore } from "../lib/prefs/PreferenceStore";

export function useSound(prefs: PreferenceStore) {
  const engineRef = useRef<WebAudioSoundEngine | null>(null);

  if (engineRef.current === null) {
    engineRef.current = new WebAudioSoundEngine();
  }

  // Sync gain from preferences whenever prefs change
  useEffect(() => {
    const { sound } = prefs.read();
    engineRef.current?.setGain(sound.muted, sound.volume);
  });

  const unlock = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    await engine.unlock();
    await engine.load();
    const { sound } = prefs.read();
    engine.setGain(sound.muted, sound.volume);
  }, [prefs]);

  const play = useCallback((id: SfxId) => {
    engineRef.current?.play(id);
  }, []);

  return { unlock, play, engine: engineRef.current };
}
