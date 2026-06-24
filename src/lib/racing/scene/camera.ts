export interface RunnerPos {
  id: string;
  positionM: number;
  rank: number;
  slot: number;
}

/** Sort runners by positionM descending; ties by rank asc, then slot asc. */
function sorted(runners: RunnerPos[]): RunnerPos[] {
  return [...runners].sort((a, b) => {
    if (b.positionM !== a.positionM) return b.positionM - a.positionM;
    if (a.rank !== b.rank) return a.rank - b.rank;
    return a.slot - b.slot;
  });
}

/** Returns the id of the current selection, defaulting to the leader. */
function resolveCurrentId(runners: RunnerPos[], currentId: string | null): string {
  if (runners.length === 0) return "";
  const s = sorted(runners);
  if (currentId === null) return s[0].id;
  return currentId;
}

/**
 * Returns the id of the runner immediately ahead (up) or behind (down) by positionM.
 * Ties broken by rank then slot. Clamps at field boundaries.
 */
export function selectAdjacentRunner(
  runners: RunnerPos[],
  currentId: string | null,
  dir: "up" | "down",
): string {
  if (runners.length === 0) return "";
  const s = sorted(runners); // index 0 = leader (highest positionM)
  const resolvedId = resolveCurrentId(runners, currentId);
  const idx = s.findIndex((r) => r.id === resolvedId);
  const current = idx === -1 ? s[0] : s[idx];

  if (dir === "up") {
    // ahead = strictly greater positionM; among ties, pick by rank then slot
    // In sorted order (desc), "ahead" means moving toward index 0
    // Find candidates with positionM strictly > current.positionM
    const candidates = s.filter((r) => r.positionM > current.positionM);
    if (candidates.length === 0) return current.id; // already at front
    // Pick the one with the smallest positionM among those strictly greater (nearest ahead)
    const minAheadPos = Math.min(...candidates.map((r) => r.positionM));
    const nearest = candidates
      .filter((r) => r.positionM === minAheadPos)
      .sort((a, b) => a.rank - b.rank || a.slot - b.slot)[0];
    return nearest.id;
  } else {
    // behind = strictly lesser positionM
    const candidates = s.filter((r) => r.positionM < current.positionM);
    if (candidates.length === 0) return current.id; // already at back
    const maxBehindPos = Math.max(...candidates.map((r) => r.positionM));
    const nearest = candidates
      .filter((r) => r.positionM === maxBehindPos)
      .sort((a, b) => a.rank - b.rank || a.slot - b.slot)[0];
    return nearest.id;
  }
}

/** World position the camera centers on: selected runner or leader if null. */
export function cameraFocusPositionM(
  runners: RunnerPos[],
  selectedId: string | null,
): number {
  if (runners.length === 0) return 0;
  const s = sorted(runners);
  if (selectedId === null) return s[0].positionM;
  const r = runners.find((r) => r.id === selectedId);
  return r ? r.positionM : s[0].positionM;
}
