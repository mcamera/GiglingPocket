"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Standing } from "../../../lib/racing/types";
import { resolveSceneAsset } from "../../../lib/racing/scene/assets";
import { formatGap, formatTotalTime } from "../../../lib/racing/standingsTiming";

interface FinalStandingsProps {
  standings: Standing[];
  resolvePlayerName: (giglingId: string) => string | null | undefined;
  cancelled?: boolean;
}

// Reveal cadence in ms: slower for the podium (ranks 1–3), faster for the field.
const PODIUM_DELAY_MS = 800;
const FIELD_DELAY_MS  = 250;

function useReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

const MEDAL_KEY: Record<number, string> = {
  1: "medal-gold",
  2: "medal-silver",
  3: "medal-bronze",
};

const PODIUM_BORDER: Record<number, string> = {
  1: "border border-yellow-400/80",
  2: "border border-gray-300/80",
  3: "border border-amber-600/80",
};

export function FinalStandings({ standings, resolvePlayerName, cancelled }: FinalStandingsProps) {
  const reducedMotion = useReducedMotion();
  const [revealedCount, setRevealedCount] = useState(
    () => (reducedMotion ? standings.length : 0),
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (reducedMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRevealedCount(standings.length);
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRevealedCount(0);
  }, [standings, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    if (revealedCount >= standings.length) return;

    const nextRank = revealedCount + 1; // rank is 1-based; revealedCount is count so far
    const delay = nextRank <= 3 ? PODIUM_DELAY_MS : FIELD_DELAY_MS;
    timerRef.current = setTimeout(() => {
      setRevealedCount((c) => c + 1);
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [revealedCount, standings.length, reducedMotion]);

  const visible = standings.slice(0, revealedCount);

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3 py-2">
      <div className="text-[13px] sm:text-[9px] text-highlight mb-3 text-center tracking-widest">
        {cancelled ? "CANCELLED" : "FINAL STANDINGS"}
      </div>

      {standings.length === 0 && (
        <div className="text-[12px] sm:text-[7px] text-ink-muted text-center">
          Results unavailable
        </div>
      )}

      {visible.map((s) => {
        const isPodium = s.rank <= 3;
        const medalKey = MEDAL_KEY[s.rank];
        const medalUrl = medalKey ? resolveSceneAsset(medalKey) : null;
        const username = resolvePlayerName(s.gigling.id);

        return (
          <div
            key={s.gigling.id}
            className={[
              "flex items-center gap-2 py-1.5 px-1 mb-1 rounded-sm gp-standing-rise",
              isPodium ? PODIUM_BORDER[s.rank] : "",
              isPodium ? "bg-screen/40" : "",
            ].join(" ")}
          >
            {/* Medal image or spacer */}
            <div className="flex-shrink-0 w-5 flex items-center justify-center">
              {medalUrl ? (
                <Image
                  src={medalUrl}
                  alt={`rank ${s.rank} medal`}
                  width={16}
                  height={24}
                  className="object-contain"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                />
              ) : null}
            </div>

            {/* Rank */}
            <span
              className={[
                "flex-shrink-0 text-right w-4",
                isPodium
                  ? "text-[14px] sm:text-[10px] text-ink"
                  : "text-[12px] sm:text-[7px] text-ink-muted",
              ].join(" ")}
            >
              {s.rank}
            </span>

            {/* Name + rarity/faction (podium only) */}
            <span className="flex-1 min-w-0">
              <span
                className={[
                  "block truncate",
                  isPodium
                    ? "text-[14px] sm:text-[10px] text-ink font-pixel"
                    : "text-[13px] sm:text-[9px] text-ink",
                ].join(" ")}
              >
                {username ?? s.gigling.name}
              </span>
              {isPodium && (
                <span className="block text-[10px] sm:text-[6px] text-ink-muted truncate uppercase">
                  {username && <span className="mr-1.5 normal-case">{s.gigling.name}</span>}
                  {s.gigling.rarity}
                  {s.gigling.faction && <span className="ml-1.5">{s.gigling.faction}</span>}
                </span>
              )}
            </span>

            {/* Timing */}
            <span className="flex-shrink-0 text-right">
              {s.rank === 1 && s.finishSeconds != null && (
                <span className="block text-[13px] sm:text-[9px] text-highlight">
                  {formatTotalTime(s.finishSeconds)}
                </span>
              )}
              {s.rank >= 2 && s.gapToWinnerSeconds != null && (
                <span
                  className={[
                    "block",
                    isPodium
                      ? "text-[11px] sm:text-[7px] text-ink-muted"
                      : "text-[10px] sm:text-[6px] text-ink-muted",
                  ].join(" ")}
                >
                  {formatGap(s.gapToWinnerSeconds)}
                </span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
