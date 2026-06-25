"use client";

import { MutableRefObject, useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import type { RaceAnimState } from "../../../../lib/racing/types";
import type { SceneRunner, SceneViewModel } from "../../../../lib/racing/scene/types";
import { weatherForTemp } from "../../../../lib/racing/scene/weather";
import { factionAtPositionM } from "../../../../lib/racing/scene/factionZone";
import { resolveSceneAsset } from "../../../../lib/racing/scene/assets";
import { FACTION_COLORS, FACTION_NAMES } from "../../../../lib/racing/faction";
import { useRaceCamera } from "../../../../hooks/useRaceCamera";
import { ParallaxBackground } from "./ParallaxBackground";
import { RunnerSprite } from "./RunnerSprite";
import { WeatherOverlay } from "./WeatherOverlay";
import { RaceHud } from "./RaceHud";
import { RaceProgressBar } from "./RaceProgressBar";

interface RaceSceneProps {
  animState: RaceAnimState;
  raceTemp?: string | null;
  knownNames?: Map<string, string>;
  playerPetId?: string | null;
  isReplay?: boolean;
  navRef?: MutableRefObject<((dir: "Up" | "Down") => void) | null>;
  hudRef?: MutableRefObject<(() => void) | null>;
  raceId?: string;
  /** Freeze every gigling's gait (loading intros). */
  frozen?: boolean;
}

// Vertical zone fractions of total scene height
const ZONE_SKY   = 0.35;  // sky + distant mountains (weather)
const ZONE_MID   = 0.25;  // crowd grandstand (faction)
const ZONE_TRACK = 0.40;  // track surface image (3-band asset)
// Total: 1.00

// The track asset has a fixed 3-band layout: top 15% kerb / middle 70% flat
// running surface / bottom 15% kerb. Runners must live inside the flat middle.
const TRACK_KERB = 0.15;       // top & bottom decorative band fraction
const RUN_BAND   = 1 - 2 * TRACK_KERB; // 0.70 flat middle

const CAMERA_ANCHOR = 0.45;
// Zoom: metres visible at once = sceneW / PX_PER_M.  6 ≈ 80 m on a 480 px screen.
const PX_PER_M = 6;
// Gigling on-screen cell size as a fraction of scene height — this is the MAX size,
// used as-is for small fields. Large fields shrink below it (see cellPx) so 8 runners
// read as a peloton instead of piling into one blob.
const GIGLING_FRAC = 0.26;
// Minimum gap between adjacent lane centers, as a fraction of the gigling cell.
// Calibrated so a field of ≤4 (which already reads well) keeps its full-size sprites,
// while 5–8 runners shrink just enough to preserve this same separation.
const MIN_LANE_SEP_FRAC = 0.24;
// Creature extents within its (padded) cell, measured from the cell center, as fractions
// of cell size: head ~0.28 above center, hooves ~0.31 below. Used to keep feet on the
// running surface and let heads use the top room.
const GIGLING_HEAD_FRAC = 0.28;
const GIGLING_FOOT_FRAC = 0.31;
// finish-line.png trimmed aspect (74×564 ≈ 0.131).
const FINISH_ASPECT = 0.131;

function useReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function RaceScene({
  animState,
  raceTemp,
  knownNames,
  playerPetId,
  isReplay = false,
  navRef,
  hudRef,
  raceId,
  frozen = false,
}: RaceSceneProps) {
  const reducedMotion = useReducedMotion();
  const { participants, segments, totalTicks, done, trackLengthM } = animState;
  const fieldSize = Math.max(2, Math.min(8, participants.length || 2));

  // Measure actual container pixel dimensions
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 480, h: 240 });
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setDims({ w: Math.max(1, width), h: Math.max(1, height) });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const { w: sceneW, h: sceneH } = dims;

  // Track image band (the 3-band asset occupies the bottom ZONE_TRACK).
  const trackTop = sceneH * (ZONE_SKY + ZONE_MID);
  const trackH   = sceneH * ZONE_TRACK;
  // Flat running surface = middle 70% of the track image.
  const runBandTop = trackTop + trackH * TRACK_KERB;
  const runBandH   = trackH * RUN_BAND;

  const phase: SceneViewModel["phase"] = done ? "finished" : totalTicks === 0 ? "waiting" : "running";

  const runnerPositions = useMemo(
    () => participants.map((p) => ({ id: p.id, positionM: p.positionM, rank: p.rank, slot: p.slot })),
    [participants],
  );

  const { camera, nav } = useRaceCamera(runnerPositions, raceId);

  useEffect(() => {
    if (navRef) navRef.current = nav;
    return () => { if (navRef) navRef.current = null; };
  }, [navRef, nav]);

  // HUD visibility — toggled by SELECT via hudRef (wired from ConsoleShell).
  const [hudVisible, setHudVisible] = useState(true);
  useEffect(() => {
    if (hudRef) hudRef.current = () => setHudVisible((v) => !v);
    return () => { if (hudRef) hudRef.current = null; };
  }, [hudRef]);

  const weather   = weatherForTemp(raceTemp);
  const factionId = factionAtPositionM(segments, camera.focusPositionM);
  const trackUrl  = resolveSceneAsset(`track-${weather}`);
  const finishUrl = resolveSceneAsset("finish-line");

  // Giglings render at the base size for small fields. For large fields the cell
  // shrinks so adjacent lane centers stay separated by at least MIN_LANE_SEP_FRAC of
  // the cell — otherwise 8 runners (whose lane span is tiny) would stack into one blob.
  // Derivation: span = laneAreaH − cell·(HEAD+FOOT); require span/(N−1) ≥ cell·SEP.
  const baseCell = sceneH * GIGLING_FRAC;
  const laneAreaH = Math.max(1, (runBandTop + runBandH) - trackTop);
  const maxCellForField = fieldSize > 1
    ? laneAreaH / ((fieldSize - 1) * MIN_LANE_SEP_FRAC + GIGLING_HEAD_FRAC + GIGLING_FOOT_FRAC)
    : baseCell;
  const cellPx = Math.max(18, Math.round(Math.min(baseCell, maxCellForField)));

  // Place the giglings so their FEET stay on the flat surface (off the bottom kerb/zebra)
  // while their HEADS may use the room at the very top of the track band. The creature
  // sits ~0.28·cell above and ~0.31·cell below its cell center.
  const topCenter    = trackTop + cellPx * GIGLING_HEAD_FRAC;                 // head at track top
  const bottomCenter = runBandTop + runBandH - cellPx * GIGLING_FOOT_FRAC;    // feet at surface bottom
  const span = Math.max(0, bottomCenter - topCenter);
  const laneStep = fieldSize > 1 ? span / (fieldSize - 1) : 0;

  // Absolute y (lane center) from top of scene, evenly distributed top→bottom.
  function laneAbsY(laneIndex: number): number {
    return fieldSize > 1 ? topCenter + laneIndex * laneStep : (topCenter + bottomCenter) / 2;
  }

  const sceneRunners: SceneRunner[] = useMemo(() => {
    const bySlot = [...participants].sort((a, b) => a.slot - b.slot);
    return bySlot.map((p, laneIndex) => ({
      id: p.id,
      slot: p.slot,
      positionM: p.positionM,
      progress: p.progress,
      rank: p.rank,
      laneIndex,
      color: p.color ?? FACTION_COLORS[laneIndex % 8 + 1] ?? "#6b7280",
      factionId: p.factionId ?? 0,
      name: knownNames?.get(p.id) ?? `#${p.id.slice(-4)}`,
      isLeader: p.rank === 1,
      isYou: !!playerPetId && p.id === playerPetId,
      isSelected: p.id === camera.selectedPetId,
      boosted: p.speedMultiplier > 1,
      finished: p.finished,
    }));
  }, [participants, playerPetId, camera.selectedPetId, knownNames]);

  // World → screen mapping
  const cameraOffsetPx = camera.focusPositionM * PX_PER_M - sceneW * CAMERA_ANCHOR;
  function toScreenX(positionM: number): number {
    return positionM * PX_PER_M - cameraOffsetPx;
  }

  // Off-screen YOU marker
  const you = sceneRunners.find((r) => r.isYou) ?? null;
  let showYouOffscreen = false;
  let youDir: "left" | "right" = "right";
  if (you) {
    const x = toScreenX(you.positionM);
    if (x < 0)      { showYouOffscreen = true; youDir = "left"; }
    else if (x > sceneW) { showYouOffscreen = true; youDir = "right"; }
  }

  const isPreRace = phase === "waiting";

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden font-pixel"
      style={{ background: "#0a1628" }}
    >
      {/* ── 1. Parallax background (sky + crowd) ── */}
      <ParallaxBackground
        segments={segments}
        weather={weather}
        cameraOffsetPx={reducedMotion ? 0 : cameraOffsetPx}
        pxPerM={PX_PER_M}
        sceneW={sceneW}
        reducedMotion={reducedMotion}
        zoneSky={ZONE_SKY}
        zoneMid={ZONE_MID}
      />

      {/* ── 2. Track surface (3-band asset, scrolls with the runners) ── */}
      <div
        className="absolute left-0 right-0"
        style={{ top: trackTop, height: trackH, zIndex: 2 }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: trackUrl ? `url(${trackUrl})` : undefined,
            backgroundRepeat: "repeat-x",
            backgroundSize: "auto 100%",
            backgroundPosition: `${-(cameraOffsetPx | 0)}px 0`,
            imageRendering: "pixelated",
            backgroundColor: weather === "snow" ? "#b8cfe8" : weather === "heat" ? "#7c3d1a" : "#2a1d10",
          }}
        />

      </div>

      {/* ── 2b. Finish line — vertical banner at trackLengthM ── */}
      {finishUrl && trackLengthM > 0 && (() => {
        const fx = toScreenX(trackLengthM);
        const fh = trackH;                  // span the whole track band, more visible
        const fw = Math.max(6, fh * FINISH_ASPECT);
        if (fx < -fw || fx > sceneW + fw) return null;
        return (
          <div
            className="absolute"
            style={{
              left: fx - fw / 2,            // center the (trimmed) pole exactly on fx
              top: trackTop,
              width: fw,
              height: fh,
              backgroundImage: `url(${finishUrl})`,
              backgroundRepeat: "no-repeat",
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
              zIndex: 3,
            }}
          />
        );
      })()}

      {/* ── 3. Runners ── */}
      <div className="absolute inset-0" style={{ zIndex: 5 }}>
        {phase !== "waiting" &&
          sceneRunners.map((r) => (
            <RunnerSprite
              key={r.id}
              runner={r}
              xPx={toScreenX(Math.min(r.positionM, trackLengthM))}
              yPx={laneAbsY(r.laneIndex)}
              cellPx={cellPx}
              // Freeze on loading intros, when the whole race is done, or the instant this
              // gigling crosses the finish line (progress reaches 1). Position is clamped
              // to the finish so it stops at the line instead of sliding past it.
              paused={frozen || phase === "finished" || r.progress >= 1}
            />
          ))}

        {phase === "waiting" &&
          sceneRunners.map((r) => (
            <RunnerSprite
              key={r.id}
              runner={{ ...r, rank: 0 }}
              xPx={toScreenX(0)}
              yPx={laneAbsY(r.laneIndex)}
              cellPx={cellPx}
              paused
            />
          ))}
      </div>

      {/* ── 4. Weather overlay ── */}
      <WeatherOverlay weather={weather} reducedMotion={reducedMotion} />

      {/* ── 5. HUD (SELECT toggles) — progress bar on top, standings below ── */}
      {hudVisible && phase !== "waiting" && (
        <RaceProgressBar segments={segments} trackLengthM={trackLengthM} runners={sceneRunners} />
      )}
      {hudVisible && (
        <RaceHud
          runners={sceneRunners}
          you={you}
          showYouOffscreenMarker={showYouOffscreen}
          youOffscreenDirection={youDir}
          hudMaxHeightPx={Math.max(40, sceneH * ZONE_SKY - 16 - 8)}
        />
      )}
      {/* Off-screen YOU marker stays visible even when the HUD is hidden */}
      {!hudVisible && showYouOffscreen && you && (
        <div
          className="absolute font-pixel"
          style={{
            zIndex: 25, top: "50%",
            [youDir === "left" ? "left" : "right"]: 4,
            transform: "translateY(-50%)",
            fontSize: 8, color: "white", background: "rgba(0,0,0,0.6)",
            padding: "2px 3px", borderRadius: 3, pointerEvents: "none",
          }}
        >
          {youDir === "left" ? "◄" : "►"}
        </div>
      )}

      {/* Status label — top right, nudged below the progress bar */}
      <div
        className="absolute right-1 font-pixel"
        style={{ top: 16, fontSize: 6, color: "var(--color-ink-muted)", zIndex: 22 }}
      >
        <span className={isPreRace ? "motion-safe:animate-pulse" : ""}>
          {isPreRace ? "WAIT" : isReplay ? "REPLAY" : "LIVE"}
        </span>
      </div>

      {/* Faction label — bottom left */}
      <div
        className="absolute font-pixel"
        style={{
          bottom: 2,
          left: 4,
          fontSize: 5,
          color: FACTION_COLORS[factionId] ?? "var(--color-ink-muted)",
          opacity: 0.7,
          zIndex: 22,
        }}
      >
        {(FACTION_NAMES[factionId] ?? "NEUTRAL").toUpperCase()}
      </div>

      {/* Finished dim */}
      {phase === "finished" && (
        <div
          className="absolute inset-0"
          style={{ background: "rgba(0,0,0,0.2)", zIndex: 18, pointerEvents: "none" }}
        />
      )}
    </div>
  );
}
