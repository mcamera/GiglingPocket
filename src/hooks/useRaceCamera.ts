"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { selectAdjacentRunner, cameraFocusPositionM } from "../lib/racing/scene/camera";
import type { RunnerPos } from "../lib/racing/scene/camera";
import type { CameraState } from "../lib/racing/scene/types";

interface SelectionState {
  forRaceId: string | undefined;
  id: string | null;
  mode: "follow-leader" | "manual";
}

export function useRaceCamera(runners: RunnerPos[], raceId?: string) {
  const [selection, setSelection] = useState<SelectionState>({
    forRaceId: raceId,
    id: null,
    mode: "follow-leader",
  });

  // If raceId changed, derive a reset without needing setState-in-effect
  const isCurrentRace = selection.forRaceId === raceId;
  const effectiveId = isCurrentRace ? selection.id : null;
  const effectiveMode: "follow-leader" | "manual" = isCurrentRace ? selection.mode : "follow-leader";

  const runnersRef = useRef(runners);
  const raceIdRef = useRef(raceId);
  useLayoutEffect(() => {
    runnersRef.current = runners;
    raceIdRef.current = raceId;
  });

  const focusPositionM = cameraFocusPositionM(
    runners,
    effectiveMode === "follow-leader" ? null : effectiveId,
  );

  const camera: CameraState = {
    selectedPetId: effectiveId,
    mode: effectiveMode,
    focusPositionM,
  };

  const nav = useCallback((dir: "Up" | "Down") => {
    setSelection((prev) => {
      const isCurrentRaceInCallback = prev.forRaceId === raceIdRef.current;
      const currentId = !isCurrentRaceInCallback || prev.mode === "follow-leader" ? null : prev.id;
      const newId = selectAdjacentRunner(
        runnersRef.current,
        currentId,
        dir === "Up" ? "up" : "down",
      );
      return { forRaceId: raceIdRef.current, id: newId, mode: "manual" };
    });
  }, []);

  return { camera, nav };
}
