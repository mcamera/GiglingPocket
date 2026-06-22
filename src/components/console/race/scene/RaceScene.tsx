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

// Vertical zone splits (fractions of total scene height)
const ZONE_SKY = 0.35;      // top 35% — sky + distant background
const ZONE_MID = 0.25;      // middle 25% — scenery layer
const ZONE_TRACK = 0.40;    // bottom 40% — runner lanes

const CAMERA_ANCHOR = 0.45; // fraction from left where focused runner sits
// Zoom: metres visible = sceneWidth / PX_PER_M. 6 ≈ 80 m at 480 px wide.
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

  // Measure actual container dimensions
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
  const trackTop = sceneH * (ZONE_SKY + ZONE_MID);  // px from top where track zone starts
  const trackH   = sceneH * ZONE_TRACK;              // height of the runner band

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

  // Weather and faction theme
  const weather = weatherForTemp(raceTemp);
  const factionId = factionAtPositionM(segments, camera.focusPositionM);
  const focusTheme = { factionId, label: FACTION_NAMES[factionId] ?? "Neutral" };

  // Lane layout within the track band
  const { spacingPx, spriteScale } = laneLayout(fieldSize, trackH);
  const topPad = (trackH - spacingPx * (fieldSize - 1)) / 2;

  // Absolute y within the full scene for each lane
  function laneY(laneIndex: number): number {
    return trackTop + topPad + laneIndex * spacingPx;
  }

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

  // Camera offset drives all layers
  const cameraOffsetPx = camera.focusPositionM * PX_PER_M - sceneW * CAMERA_ANCHOR;

  function worldToScreenX(positionM: number): number {
    return positionM * PX_PER_M - cameraOffsetPx;
  }

  // Off-screen "you" marker
  const you = sceneRunners.find((r) => r.isYou) ?? null;
  let showYouOffscreenMarker = false;
  let youOffscreenDirection: "left" | "right" = "right";
  if (you) {
    const youX = worldToScreenX(you.positionM);
    if (youX < 0)      { showYouOffscreenMarker = true; youOffscreenDirection = "left"; }
    else if (youX > sceneW) { showYouOffscreenMarker = true; youOffscreenDirection = "right"; }
  }

  const isPreRace = phase === "waiting";
  const statusLabel = isPreRace ? "WAITING TO START" : isReplay ? "REPLAYING" : "RACE IN PROGRESS";

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden font-pixel"
      style={{ background: "var(--color-screen)" }}
    >
      {/* ── Background layers (fills entire scene; zones painted internally) ── */}
      <ParallaxBackground
        factionId={focusTheme.factionId}
        cameraOffsetPx={reducedMotion ? 0 : cameraOffsetPx}
        reducedMotion={reducedMotion}
        zoneSky={ZONE_SKY}
        zoneMid={ZONE_MID}
      />

      {/* ── Track ground strip — bottom of the scene ── */}
      <div
        className="absolute left-0 right-0"
        style={{
          bottom: 0,
          height: Math.max(6, trackH * 0.12),
          background: "linear-gradient(to bottom, #4a3520 0%, #2a1d0e 100%)",
          borderTop: "2px solid #6b4c2e",
          zIndex: 4,
        }}
      />

      {/* ── Track zone divider line ── */}
      <div
        className="absolute left-0 right-0"
        style={{
          top: trackTop,
          height: 1,
          background: "rgba(255,255,255,0.06)",
          zIndex: 3,
        }}
      />

      {/* ── Runners ── */}
      {phase !== "waiting" &&
        sceneRunners.map((r) => (
          <RunnerSprite
            key={r.id}
            runner={r}
            xPx={worldToScreenX(r.positionM)}
            yPx={laneY(r.laneIndex)}
            scale={spriteScale}
            reducedMotion={reducedMotion}
          />
        ))}

      {/* Pre-race starting grid */}
      {phase === "waiting" &&
        sceneRunners.map((r) => (
          <RunnerSprite
            key={r.id}
            runner={{ ...r, rank: 0 }}
            xPx={worldToScreenX(0) + r.laneIndex * 8}
            yPx={laneY(r.laneIndex)}
            scale={spriteScale * 0.9}
            reducedMotion={true}
          />
        ))}

      {/* ── Weather overlay ── */}
      <WeatherOverlay weather={weather} reducedMotion={reducedMotion} />

      {/* ── HUD ── */}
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

      {/* Finished dim */}
      {phase === "finished" && (
        <div
          className="absolute inset-0"
          style={{ background: "rgba(0,0,0,0.12)", zIndex: 18, pointerEvents: "none" }}
        />
      )}
    </div>
  );
}
