import type { TrackSegment } from "../types";

export function factionAtPositionM(segments: TrackSegment[], m: number): number {
  if (segments.length === 0) return 0;
  for (const seg of segments) {
    if (m >= seg.startM && m < seg.endM) return seg.factionId;
  }
  // below first segment
  if (m < segments[0].startM) return segments[0].factionId;
  // at or beyond last segment
  return segments[segments.length - 1].factionId;
}
