/**
 * Returns the total race time in seconds for a finisher.
 * Returns undefined when finishedAtTick is null (DNF / timing unavailable).
 */
export function finishSecondsFor(
  finishedAtTick: number | null,
  secondsPerTick: number,
): number | undefined {
  if (finishedAtTick == null) return undefined;
  return finishedAtTick * secondsPerTick;
}

/**
 * Returns the gap in seconds between a finisher and the winner (≥ 0).
 * Returns undefined when either value is undefined.
 */
export function gapToWinnerSeconds(
  entrySeconds: number | undefined,
  winnerSeconds: number | undefined,
): number | undefined {
  if (entrySeconds == null || winnerSeconds == null) return undefined;
  return Math.max(0, entrySeconds - winnerSeconds);
}

/**
 * Formats a total race time. Under 60s: "12.4s". At 60s+: "1:03.2".
 */
export function formatTotalTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds - mins * 60;
  return `${mins}:${secs.toFixed(1).padStart(4, "0")}`;
}

/**
 * Formats a gap behind the winner: "+1.23s".
 */
export function formatGap(seconds: number): string {
  return `+${seconds.toFixed(2)}s`;
}
