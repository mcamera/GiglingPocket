export type Weather = "snow" | "heat" | "clear";

export interface SceneRunner {
  id: string;
  slot: number;
  positionM: number;
  progress: number;
  rank: number;
  laneIndex: number;
  color: string;
  factionId: number;
  name: string;
  isLeader: boolean;
  isYou: boolean;
  isSelected: boolean;
  boosted: boolean;
  finished: boolean;
}

export interface CameraState {
  selectedPetId: string | null;
  mode: "follow-leader" | "manual";
  focusPositionM: number;
}

export interface SegmentTheme {
  factionId: number;
  label: string;
}

export interface SceneViewModel {
  runners: SceneRunner[];
  fieldSize: number;
  trackLengthM: number;
  weather: Weather;
  camera: CameraState;
  focusTheme: SegmentTheme;
  phase: "waiting" | "running" | "finished";
  isReplay: boolean;
}
