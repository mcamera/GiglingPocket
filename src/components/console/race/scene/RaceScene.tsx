"use client";

import { MutableRefObject, useEffect, useMemo } from "react";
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

const SCENE_HEIGHT = 220; // px, track band height
const CAMERA_ANCHOR = 0.45; // fraction from left where focused runner sits
const PX_PER_M = 2.4; // world scale: meters → pixels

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
  const { participants, segments, trackLengthM, totalTicks, done } = animState;
  const fieldSize = Math.max(2, Math.min(8, participants.length || 2));

  // Phase detection
  const phase: SceneViewModel["phase"] = done ? "finished" : totalTicks === 0 ? "waiting" : "running";

  // Build RunnerPos array for camera hook
  const runnerPositions = useMemo(
    () => participants.map((p) => ({ id: p.id, positionM: p.positionM, rank: p.rank, slot: p.slot })),
    [participants],
  );

  const { camera, nav } = useRaceCamera(runnerPositions, raceId);

  // Register nav with navRef so ConsoleShell can drive D-pad
  useEffect(() => {
    if (navRef) navRef.current = nav;
    return () => { if (navRef) navRef.current = null; };
  }, [navRef, nav]);

  // Weather
  const weather = weatherForTemp(raceTemp);

  // Faction at camera focus
  const factionId = factionAtPositionM(segments, camera.focusPositionM);
  const focusTheme = { factionId, label: FACTION_NAMES[factionId] ?? "Neutral" };

  // Layout
  const { spacingPx, spriteScale } = laneLayout(fieldSize, SCENE_HEIGHT);

  // Build SceneRunners
  const sceneRunners: SceneRunner[] = useMemo(() => {
    const sortedBySlot = [...participants].sort((a, b) => a.slot - b.slot);
    return sortedBySlot.map((p, laneIndex) => ({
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

  // Camera world offset in px
  const worldWidth = trackLengthM * PX_PER_M;
  const sceneWidthPx = 480; // logical scene width
  const cameraOffsetPx = camera.focusPositionM * PX_PER_M - sceneWidthPx * CAMERA_ANCHOR;

  // Convert runner world position → screen x
  function worldToScreenX(positionM: number): number {
    return positionM * PX_PER_M - cameraOffsetPx;
  }

  // Lane y positions — distribute vertically centered in the band
  const topPad = (SCENE_HEIGHT - spacingPx * (fieldSize - 1)) / 2;
  function laneY(laneIndex: number): number {
    return topPad + laneIndex * spacingPx;
  }

  // You marker off-screen detection
  const you = sceneRunners.find((r) => r.isYou) ?? null;
  let showYouOffscreenMarker = false;
  let youOffscreenDirection: "left" | "right" = "right";
  if (you) {
    const youX = worldToScreenX(you.positionM);
    if (youX < 0) { showYouOffscreenMarker = true; youOffscreenDirection = "left"; }
    else if (youX > sceneWidthPx) { showYouOffscreenMarker = true; youOffscreenDirection = "right"; }
  }

  // Pre-race waiting grid label
  const isPreRace = phase === "waiting";
  const statusLabel = isPreRace ? "WAITING TO START" : isReplay ? "REPLAYING" : "RACE IN PROGRESS";

  return (
    <div
      className="relative w-full overflow-hidden font-pixel"
      style={{ height: SCENE_HEIGHT, background: "var(--color-screen)" }}
    >
      {/* Layer 1: Parallax background */}
      <ParallaxBackground
        factionId={focusTheme.factionId}
        cameraOffsetPx={reducedMotion ? 0 : cameraOffsetPx}
        reducedMotion={reducedMotion}
      />

      {/* Layer 2: Track ground strip */}
      <div
        className="absolute left-0 right-0"
        style={{
          bottom: 0,
          height: 18,
          background: "linear-gradient(to bottom, #3d2b1a 0%, #2a1d0e 100%)",
          borderTop: "2px solid #5a3e28",
          zIndex: 3,
        }}
      />

      {/* Layer 3: Runners */}
      {phase !== "waiting" &&
        sceneRunners.map((r) => {
          const xPx = worldToScreenX(r.positionM);
          const yPx = laneY(r.laneIndex);
          return (
            <RunnerSprite
              key={r.id}
              runner={r}
              xPx={xPx}
              yPx={yPx}
              scale={spriteScale}
              reducedMotion={reducedMotion}
            />
          );
        })}

      {/* Pre-race: starting grid dots at x=0 */}
      {phase === "waiting" &&
        sceneRunners.map((r) => {
          const xPx = worldToScreenX(0) + r.laneIndex * 10;
          const yPx = laneY(r.laneIndex);
          return (
            <RunnerSprite
              key={r.id}
              runner={{ ...r, rank: 0 }} // hide rank label in pre-race
              xPx={xPx}
              yPx={yPx}
              scale={spriteScale * 0.85}
              reducedMotion={true} // no animation in pre-race
            />
          );
        })}

      {/* Layer 4: Weather overlay */}
      <WeatherOverlay weather={weather} reducedMotion={reducedMotion} />

      {/* Layer 5: HUD */}
      <RaceHud
        runners={sceneRunners}
        you={you}
        showYouOffscreenMarker={showYouOffscreenMarker}
        youOffscreenDirection={youOffscreenDirection}
        isReplay={isReplay}
      />

      {/* Status label */}
      <div
        className="absolute bottom-0 left-0 right-0 text-center"
        style={{ fontSize: 5, color: "var(--color-ink-muted)", zIndex: 20, paddingBottom: 2 }}
      >
        <span className={isPreRace ? "motion-safe:animate-pulse" : ""}>{statusLabel}</span>
      </div>

      {/* Finish state: dim overlay */}
      {phase === "finished" && (
        <div
          className="absolute inset-0"
          style={{ background: "rgba(0,0,0,0.15)", zIndex: 18, pointerEvents: "none" }}
        />
      )}
    </div>
  );
}
