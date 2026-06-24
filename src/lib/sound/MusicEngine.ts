import type { MusicTrackId } from "./musicContext";
import { MUSIC_TRACK_FILES } from "./musicContext";

const MUSIC_ATTENUATION = 0.6; // music bus is quieter than SFX at the same master volume

function clampVolume(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export interface MusicEngine {
  /** Resume/create the AudioContext. MUST be called from a user-gesture handler. */
  unlock(): Promise<void>;
  /** True once unlocked; before this, setTrack() only records intent (silent). */
  readonly isUnlocked: boolean;
  /** Currently audible track, or null when silent. */
  readonly current: MusicTrackId | null;
  /**
   * Request the track for the current context (or null to stop).
   * No-op if id === current. Before unlock: remembered and applied on unlock().
   * Missing/failed track buffer = silent; never throws.
   */
  setTrack(id: MusicTrackId | null): void;
  /** Music bus gain = musicMuted ? 0 : clamp(volume,0,1). Does not stop current. */
  setGain(musicMuted: boolean, volume: number): void;
}

export class WebAudioMusicEngine implements MusicEngine {
  private context: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private buffers = new Map<MusicTrackId, AudioBuffer>();
  private source: AudioBufferSourceNode | null = null;
  private _isUnlocked = false;
  private _current: MusicTrackId | null = null;
  private _desired: MusicTrackId | null = null;
  private musicMuted = false;
  private volume = 0.6;

  get isUnlocked(): boolean {
    return this._isUnlocked;
  }

  get current(): MusicTrackId | null {
    return this._current;
  }

  async unlock(): Promise<void> {
    if (this._isUnlocked) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.gainNode = this.context.createGain();
      this.gainNode.connect(this.context.destination);
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
    this._isUnlocked = true;
    this.applyGain();
    if (this._desired !== null) {
      void this.startTrack(this._desired);
    }
  }

  setTrack(id: MusicTrackId | null): void {
    if (id !== null && id === this._current) return; // already playing, no restart
    this._desired = id;
    if (!this._isUnlocked) return; // applied on unlock()
    this.stopCurrent();
    if (id !== null) {
      void this.startTrack(id);
    }
  }

  private stopCurrent(): void {
    if (this.source) {
      try { this.source.stop(); } catch { /* already ended */ }
      this.source = null;
    }
    this._current = null;
  }

  private async startTrack(id: MusicTrackId): Promise<void> {
    if (!this.context || !this.gainNode) return;
    let buffer = this.buffers.get(id);
    if (!buffer) {
      try {
        const res = await fetch(MUSIC_TRACK_FILES[id]);
        const arrayBuffer = await res.arrayBuffer();
        buffer = await this.context.decodeAudioData(arrayBuffer);
        this.buffers.set(id, buffer);
      } catch {
        // Non-fatal: missing/failed track = silence
        return;
      }
    }
    // If desired changed while loading, abort — don't stomp the new track
    if (this._desired !== id) return;
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(this.gainNode);
    src.start();
    this.source = src;
    this._current = id;
  }

  setGain(musicMuted: boolean, volume: number): void {
    this.musicMuted = musicMuted;
    this.volume = clampVolume(volume);
    this.applyGain();
  }

  private applyGain(): void {
    if (!this.gainNode) return;
    this.gainNode.gain.value = this.musicMuted ? 0 : this.volume * MUSIC_ATTENUATION;
  }
}
