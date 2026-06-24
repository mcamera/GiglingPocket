"use client";

import { useEffect, useRef, useCallback } from "react";
import { WebAudioMusicEngine } from "../lib/sound/MusicEngine";
import type { MusicTrackId } from "../lib/sound/musicContext";
import type { PreferenceStore } from "../lib/prefs/PreferenceStore";

export function useBackgroundMusic(prefs: PreferenceStore) {
  const engineRef = useRef<WebAudioMusicEngine | null>(null);

  if (engineRef.current === null) {
    engineRef.current = new WebAudioMusicEngine();
  }

  // Sync music gain from preferences on every render (mirrors useSound pattern)
  useEffect(() => {
    const { sound } = prefs.read();
    engineRef.current?.setGain(sound.musicMuted, sound.musicVolume);
  });

  const unlock = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    await engine.unlock();
    const { sound } = prefs.read();
    engine.setGain(sound.musicMuted, sound.volume);
  }, [prefs]);

  const setContext = useCallback((track: MusicTrackId | null) => {
    engineRef.current?.setTrack(track);
  }, []);

  const setGain = useCallback((musicMuted: boolean, volume: number) => {
    engineRef.current?.setGain(musicMuted, volume);
  }, []);

  return { unlock, setContext, setGain };
}
