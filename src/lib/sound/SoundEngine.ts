export type SfxId = "boot" | "navigate" | "confirm" | "back" | "error" | "race-start" | "item-used" | "race-end";

export interface SoundEngine {
  /** Resume/create the AudioContext. MUST be called from a user-gesture handler. */
  unlock(): Promise<void>;
  /** True once unlocked; before this, play() is a silent no-op (never throws). */
  readonly isUnlocked: boolean;
  /** Preload+decode all SFX buffers. Idempotent. */
  load(): Promise<void>;
  /** Play one SFX through the master gain bus. Unknown id = no-op + dev warn. */
  play(id: SfxId): void;
  /** Master gain = muted ? 0 : volume (0..1). Clamps volume to [0,1]. */
  setGain(muted: boolean, volume: number): void;
}

const VALID_SFX_IDS: SfxId[] = ["boot", "navigate", "confirm", "back", "error", "race-start", "item-used", "race-end"];

function clampVolume(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export class WebAudioSoundEngine implements SoundEngine {
  private context: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private buffers = new Map<SfxId, AudioBuffer>();
  private _isUnlocked = false;
  private _isReady = false; // unlocked + buffers loaded
  private pendingQueue: SfxId[] = [];
  private muted = false;
  private volume = 0.6;

  get isUnlocked(): boolean {
    return this._isUnlocked;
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
  }

  async load(): Promise<void> {
    if (!this.context) return;
    const fetches = VALID_SFX_IDS.map(async (id) => {
      if (this.buffers.has(id)) return;
      try {
        const res = await fetch(`/sfx/${id}.mp3`);
        const arrayBuffer = await res.arrayBuffer();
        const audioBuffer = await this.context!.decodeAudioData(arrayBuffer);
        this.buffers.set(id, audioBuffer);
      } catch {
        // Non-fatal: missing SFX file just means silence for that id
      }
    });
    await Promise.all(fetches);
    if (this._isUnlocked) {
      this._isReady = true;
      const queue = this.pendingQueue.splice(0);
      for (const id of queue) this.playImmediate(id);
    }
  }

  play(id: SfxId): void {
    if (!VALID_SFX_IDS.includes(id)) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[SoundEngine] Unknown SfxId: ${id}`);
      }
      return;
    }
    if (!this._isReady) {
      this.pendingQueue.push(id);
      return;
    }
    this.playImmediate(id);
  }

  private playImmediate(id: SfxId): void {
    if (!this.context || !this.gainNode) return;
    const buffer = this.buffers.get(id);
    if (!buffer) return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.gainNode);
    source.start();
  }

  setGain(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = clampVolume(volume);
    this.applyGain();
  }

  private applyGain(): void {
    if (!this.gainNode) return;
    this.gainNode.gain.value = this.muted ? 0 : this.volume;
  }
}
