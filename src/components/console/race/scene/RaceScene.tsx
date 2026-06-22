"use client";

import { MutableRefObject, useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import type { RaceAnimState } from "../../../../lib/racing/types";
import type { SceneRunner, SceneViewModel } from "../../../../lib/racing/scene/types";
import { weatherForTemp } from "../../../../lib/racing/scene/weather";
import { factionAtPositionM } from "../../../../lib/racing/scene/factionZone";
import { laneLayout } from "../../../../lib/racing/scene/layout";
import { FACTION_COLORS, FACTION_NAMES } from "../../../../lib/racing/faction";
import { useRaceCamera } from "../../../../hooks/useRaceCamera";
import { ParallaxBackground } from "./ParallaxBackground";
import { RunnerSprite } from "./RunnerSprite";
import { WeatherOverlay } from "./WeatherOverlay";
import { RaceHud } from "./RaceHud";

interface RaceSceneProps {
  animState: RaceAnimState;
  raceTemp?: string | null;
  knownNames?: Map<string, string>;
  playerPetId?: string | null;
  isReplay?: boolean;
  navRef?: MutableRefObject<((dir: "Up" | "Down") => void) | null>;
  raceId?: string;
}

// Vertical zone fractions of total scene height
const ZONE_SKY      = 0.35;  // sky + distant mountains
const ZONE_MID      = 0.25;  // rolling hills + trees
const ZONE_RUNNERS  = 0.30;  // actual runner lanes (above ground)
const ZONE_GROUND   = 0.10;  // dirt ground strip (below runners)
// Total: 1.00

const CAMERA_ANCHOR = 0.45;
// Zoom: metres visible at once = sceneW / PX_PER_M.  6 ≈ 80 m on a 480 px screen.
const PX_PER_M = 6;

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
  raceId,
}: RaceSceneProps) {
  const reducedMotion = useReducedMotion();
  const { participants, segments, totalTicks, done } = animState;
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

  // Pixel positions of each zone
  const runnerTop  = sceneH * (ZONE_SKY + ZONE_MID);         // top of runner zone
  const runnerH    = sceneH * ZONE_RUNNERS;                   // height of runner zone
  const groundTop  = runnerTop + runnerH;                     // top of ground strip
  const groundH    = sceneH * ZONE_GROUND;                    // height of ground strip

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

  const weather   = weatherForTemp(raceTemp);
  const factionId = factionAtPositionM(segments, camera.focusPositionM);

  // Lane layout distributes runners evenly within the runner zone
  const { spacingPx, spriteScale } = laneLayout(fieldSize, runnerH);
  const topPad = (runnerH - spacingPx * (fieldSize - 1)) / 2;

  // Absolute y from top of scene
  function laneAbsY(laneIndex: number): number {
    return runnerTop + topPad + laneIndex * spacingPx;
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

  // Lane line y positions for the track markings (1 per lane)
  const laneLineYs = Array.from({ length: fieldSize }, (_, i) => laneAbsY(i));

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden font-pixel"
      style={{ background: "#0a1628" }}
    >
      {/* ── 1. Parallax background (sky + hills) ── */}
      <ParallaxBackground
        factionId={factionId}
        cameraOffsetPx={reducedMotion ? 0 : cameraOffsetPx}
        reducedMotion={reducedMotion}
        zoneSky={ZONE_SKY}
        zoneMid={ZONE_MID}
      />

      {/* ── 2. Track runner zone (dark dirt base) ── */}
      <div
        className="absolute left-0 right-0"
        style={{ top: runnerTop, height: runnerH + groundH, zIndex: 2 }}
      >
        {/* Dirt base for runner zone */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(to bottom, #2a1d10 0%, #1e1408 100%)",
          }}
        />

        {/* Lane lines — one dotted horizontal line per runner lane */}
        {laneLineYs.map((absY, i) => (
          <div
            key={i}
            className="absolute left-0 right-0"
            style={{
              top: absY - runnerTop,
              height: 1,
              background: `repeating-linear-gradient(
                to right,
                rgba(255,255,255,0.30) 0px 10px,
                transparent 10px 18px
              )`,
            }}
          />
        ))}

        {/* Ground dirt strip with hard border */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{
            height: groundH,
            borderTop: "2px solid #7c4f1e",
            background: "repeating-linear-gradient(90deg, #6b3d12 0 20px, #5a3210 20px 40px)",
          }}
        />
      </div>

      {/* ── 3. Runners ── */}
      <div className="absolute inset-0" style={{ zIndex: 5 }}>
        {phase !== "waiting" &&
          sceneRunners.map((r) => (
            <RunnerSprite
              key={r.id}
              runner={r}
              xPx={toScreenX(r.positionM)}
              yPx={laneAbsY(r.laneIndex)}
              scale={spriteScale}
              reducedMotion={reducedMotion}
            />
          ))}

        {phase === "waiting" &&
          sceneRunners.map((r) => (
            <RunnerSprite
              key={r.id}
              runner={{ ...r, rank: 0 }}
              xPx={toScreenX(0) + r.laneIndex * 6}
              yPx={laneAbsY(r.laneIndex)}
              scale={spriteScale * 0.9}
              reducedMotion={true}
            />
          ))}
      </div>

      {/* ── 4. Weather overlay ── */}
      <WeatherOverlay weather={weather} reducedMotion={reducedMotion} />

      {/* ── 5. HUD ── */}
      <RaceHud
        runners={sceneRunners}
        you={you}
        showYouOffscreenMarker={showYouOffscreen}
        youOffscreenDirection={youDir}
        isReplay={isReplay}
      />

      {/* Status label — top right, doesn't cover runners */}
      <div
        className="absolute top-1 right-1 font-pixel"
        style={{ fontSize: 5, color: "var(--color-ink-muted)", zIndex: 22 }}
      >
        <span className={isPreRace ? "motion-safe:animate-pulse" : ""}>
          {isPreRace ? "WAIT" : isReplay ? "REPLAY" : "LIVE"}
        </span>
      </div>

      {/* Faction label — bottom left */}
      <div
        className="absolute font-pixel"
        style={{
          bottom: groundH + 2,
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
