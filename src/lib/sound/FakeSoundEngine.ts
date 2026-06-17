import type { SfxId, SoundEngine } from "./SoundEngine";

export interface GainRecord {
  muted: boolean;
  volume: number;
}

export class FakeSoundEngine implements SoundEngine {
  readonly plays: SfxId[] = [];
  readonly gainHistory: GainRecord[] = [];
  private _isUnlocked = false;

  get isUnlocked(): boolean {
    return this._isUnlocked;
  }

  async unlock(): Promise<void> {
    this._isUnlocked = true;
  }

  async load(): Promise<void> {
    // no-op
  }

  play(id: SfxId): void {
    if (!this._isUnlocked) return;
    this.plays.push(id);
  }

  setGain(muted: boolean, volume: number): void {
    this.gainHistory.push({ muted, volume });
  }

  reset(): void {
    this.plays.length = 0;
    this.gainHistory.length = 0;
    this._isUnlocked = false;
  }
}
