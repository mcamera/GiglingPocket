"use client";

import { MutableRefObject, useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import type { RaceAnimState } from "../../../../lib/racing/types";
import type { SceneRunner, SceneViewModel } from "../../../../lib/racing/scene/types";
import { weatherForTemp } from "../../../../lib/racing/scene/weather";
import { factionAtPositionM } from "../../../../lib/racing/scene/factionZone";
import { resolveSceneAsset } from "../../../../lib/racing/scene/assets";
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
// Approx. sprite height (BODY_H 18 + LEG_H 10) used to inset lanes off the kerbs.
const SPRITE_H = 28;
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
  raceId,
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

  const weather   = weatherForTemp(raceTemp);
  const factionId = factionAtPositionM(segments, camera.focusPositionM);
  const trackUrl  = resolveSceneAsset(`track-${weather}`);
  const finishUrl = resolveSceneAsset("finish-line");

  // Lane layout distributes runners evenly within the flat running band.
  const { spriteScale } = laneLayout(fieldSize, runBandH);

  // Inset lanes by half a sprite so feet/heads never spill onto the kerbs.
  const halfSprite = (SPRITE_H * spriteScale) / 2;
  const innerTop = runBandTop + halfSprite;
  const innerH   = Math.max(0, runBandH - 2 * halfSprite);
  const laneStep = fieldSize > 1 ? innerH / (fieldSize - 1) : 0;

  // Absolute y (lane center) from top of scene
  function laneAbsY(laneIndex: number): number {
    return fieldSize > 1 ? innerTop + laneIndex * laneStep : runBandTop + runBandH / 2;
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

        {/* Faint lane guide lines inside the flat running band */}
        {laneLineYs.map((absY, i) => (
          <div
            key={i}
            className="absolute left-0 right-0"
            style={{
              top: absY - trackTop,
              height: 1,
              background:
                "repeating-linear-gradient(to right, rgba(255,255,255,0.18) 0px 10px, transparent 10px 18px)",
            }}
          />
        ))}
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
