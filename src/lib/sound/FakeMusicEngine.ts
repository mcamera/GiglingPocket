import type { MusicEngine } from "./MusicEngine";
import type { MusicTrackId } from "./musicContext";

export interface MusicGainRecord {
  musicMuted: boolean;
  volume: number;
}

export class FakeMusicEngine implements MusicEngine {
  isUnlocked = false;
  current: MusicTrackId | null = null;
  readonly trackHistory: (MusicTrackId | null)[] = [];
  readonly gainHistory: MusicGainRecord[] = [];
  private desired: MusicTrackId | null = null;

  async unlock(): Promise<void> {
    this.isUnlocked = true;
    if (this.desired !== null) {
      this.current = this.desired;
    }
  }

  setTrack(id: MusicTrackId | null): void {
    if (id !== null && id === this.current) return;
    this.desired = id;
    this.trackHistory.push(id);
    if (this.isUnlocked) {
      this.current = id;
    }
  }

  setGain(musicMuted: boolean, volume: number): void {
    this.gainHistory.push({ musicMuted, volume });
  }

  reset(): void {
    this.isUnlocked = false;
    this.current = null;
    this.desired = null;
    this.trackHistory.length = 0;
    this.gainHistory.length = 0;
  }
}
