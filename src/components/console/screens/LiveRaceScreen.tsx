"use client";

import { MutableRefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RacingApiClient } from "../../../lib/racing/RacingApiClient";
import type { RaceSocket } from "../../../lib/racing/RaceSocket";
import type { SfxId } from "../../../lib/sound/SoundEngine";
import type { AnimParticipant, Gigling, RaceAnimState } from "../../../lib/racing/types";
import { useLiveRace } from "../../../hooks/useLiveRace";
import { useUsernames } from "../../../hooks/useUsernames";
import { RaceTrack } from "../race/RaceTrack";
import { ItemEventToast } from "../race/ItemEventToast";
import { FinalStandings } from "../race/FinalStandings";
import { statusLabel } from "../../../lib/racing/phase";

interface LiveRaceScreenProps {
  raceId: string;
  apiClient: RacingApiClient;
  socket: RaceSocket;
  playSfx: (id: SfxId) => void;
  onViewGigling?: (gigling: Gigling) => void;
  onBack?: () => void;
  /** Set when the player joined this race (not just spectating). Enables LEAVE RACE. */
  playerPetId?: string | null;
  onLeaveRace?: () => Promise<void>;
  leaveState?: "idle" | "pending" | "error";
  leaveError?: string | null;
  /** When set, leaving is currently blocked (e.g. leave cooldown) — disables the button + shows why. */
  leaveDisabledReason?: string | null;
  /** When set (and the race is open and not yet joined), shows a JOIN RACE button in the lobby. */
  onJoinRace?: () => void;
  /** Disable race recording (e.g. during replay playback). */
  disableRecording?: boolean;
  /** Override poll interval in ms (default 3000; set lower for replay). */
  pollIntervalMs?: number;
  /** Always show debug log (useful in replay/dev mode). */
  showDebugLog?: boolean;
  /** D-pad Up/Down camera navigation ref (set by RaceScene, consumed by ConsoleShell). */
  liveRaceNavRef?: MutableRefObject<((intent: "Up" | "Down") => void) | null>;
  /** SELECT toggles the race HUD (set by RaceScene, consumed by ConsoleShell). */
  liveRaceHudRef?: MutableRefObject<(() => void) | null>;
  /** START toggles replay pause — set only while a replay scene is playing, null otherwise. */
  liveRacePauseRef?: MutableRefObject<(() => void) | null>;
  /** Reports replay pause state (used to silence music while paused). */
  onPausedChange?: (paused: boolean) => void;
  /** Emitted when this screen transitions between music phases. */
  onPhaseChange?: (phase: "menu" | "racing" | "standings") => void;
}

export function LiveRaceScreen({
  raceId,
  apiClient,
  socket,
  playSfx,
  onViewGigling: _onViewGigling,
  onBack,
  playerPetId,
  onLeaveRace,
  leaveState = "idle",
  leaveError,
  leaveDisabledReason,
  onJoinRace,
  disableRecording,
  pollIntervalMs,
  showDebugLog,
  liveRaceNavRef,
  liveRaceHudRef,
  liveRacePauseRef,
  onPausedChange,
  onPhaseChange,
}: LiveRaceScreenProps) {
  const { race, state, socketState, items, debugLog, animState, animFetching, preRaceState, paused, togglePause } = useLiveRace(raceId, apiClient, socket, { recording: !disableRecording, pollIntervalMs });

  // Map petId → owner address (from race entries) and resolve owner usernames.
  const ownerByPetId = new Map((race?.participants ?? []).map((p) => [p.gigling.id, p.gigling.ownerAddress ?? null]));
  const usernames = useUsernames(Array.from(ownerByPetId.values()), apiClient);
  const playerNameFor = (petId: string): string | null => {
    const addr = ownerByPetId.get(petId);
    return addr ? usernames.get(addr.toLowerCase()) ?? null : null;
  };

  // Synthetic animState for the pre-race starting grid (pets at position 0, no tick data yet)
  const preRaceAnimState: RaceAnimState | null = preRaceState && !animState
    ? {
        participants: preRaceState.pets.map((p): AnimParticipant => ({
          id: p.id, slot: p.slot, positionM: 0, progress: 0,
          rank: p.slot + 1, speedMultiplier: 1, finished: false, color: p.color,
        })),
        segments: preRaceState.segments,
        trackLengthM: preRaceState.trackLengthM,
        tick: 0,
        totalTicks: 0, // signals pre-race to RaceTrack
        done: false,
      }
    : null;
  const logEndRef = useRef<HTMLDivElement>(null);
  const prevStatusRef = useRef<string | null>(null);
  const prevItemCountRef = useRef(0);

  // Auto-scroll debug log to bottom on new entries
  useLayoutEffect(() => {
    logEndRef.current?.scrollIntoView({ block: "end" });
  }, [debugLog]);

  // SFX: race-start when transitioning to resolving (field full → offchain resolver running)
  useEffect(() => {
    if (!race) return;
    const prev = prevStatusRef.current;
    if (prev !== race.status) {
      if (race.status === "resolving") playSfx("race-start");
      if (race.status === "resolved") playSfx("race-end");
      prevStatusRef.current = race.status;
    }
  }, [race, playSfx]);

  // SFX: item-used when a new item event arrives
  useEffect(() => {
    if (items.length > prevItemCountRef.current) {
      playSfx("item-used");
    }
    prevItemCountRef.current = items.length;
  }, [items, playSfx]);

  const isReconnecting = socketState === "reconnecting" || socketState === "connecting";
  const status = race?.status ?? null;
  const done = !!animState?.done;

  // A genuine REPLAY started already resolved; a LIVE race that we watched go open/resolving
  // and then finished is NOT a replay (so it shouldn't say REPLAY when it ends).
  const [sawLive, setSawLive] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (status === "open" || status === "resolving") setSawLive(true);
  }, [status]);
  const isReplay = status === "resolved" && !sawLive;

  // Hold the finished scene (giglings stopped at the line) for a beat before the
  // final standings, for a slower end-of-race transition.
  const [standingsReady, setStandingsReady] = useState(false);
  useEffect(() => {
    if (!done) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStandingsReady(false);
      return;
    }
    const t = setTimeout(() => setStandingsReady(true), 3000);
    return () => clearTimeout(t);
  }, [done]);

  // Loading intro overlay: replay shows a frozen "LOADING REPLAY" splash (the hook delays
  // playback ~2s); a live race shows "LOADING LIVE RACE" until a gigling actually moves.
  const raceMoving = !!animState?.participants.some((p) => p.positionM > 0.01);
  let loadingLabel: string | null = null;
  if (state === "ready" && race && status !== "open" && !done) {
    if (isReplay) {
      if (animFetching || !animState) loadingLabel = "LOADING REPLAY";
    } else if (animFetching || (!!animState && !raceMoving)) {
      loadingLabel = "WAITING FOR THE SERVER";
    }
  }
  const sceneActive = state === "ready" && !!race && (animFetching || (!!animState && !animState.done) || (done && !standingsReady));

  const isStandingsVisible = state === "ready" && !!race && !animFetching &&
    ((done && standingsReady) || (!animState && (status === "resolved" || status === "cancelled")));
  // "menu" while in lobby or loading overlay; "racing" only when scene runs; "standings" at end
  const musicPhase: "menu" | "racing" | "standings" = isStandingsVisible
    ? "standings"
    : (sceneActive && loadingLabel === null)
      ? "racing"
      : "menu";
  useEffect(() => {
    if (!onPhaseChange) return;
    onPhaseChange(musicPhase);
  }, [musicPhase, onPhaseChange]);

  // START pauses/unpauses — only for a replay scene that's actually playing.
  const canPauseReplay = isReplay && sceneActive && loadingLabel === null;
  useEffect(() => {
    if (!liveRacePauseRef) return;
    liveRacePauseRef.current = canPauseReplay ? togglePause : null;
    return () => { if (liveRacePauseRef) liveRacePauseRef.current = null; };
  }, [liveRacePauseRef, canPauseReplay, togglePause]);

  // Report pause state so the shell can silence music while paused.
  const effectivePaused = paused && canPauseReplay;
  useEffect(() => {
    onPausedChange?.(effectivePaused);
    return () => onPausedChange?.(false);
  }, [effectivePaused, onPausedChange]);

  // petId → display name (owner username when known, else the gigling name) for the HUD.
  const knownNames = new Map<string, string>(
    (race?.participants ?? []).map((p) => [p.gigling.id, playerNameFor(p.gigling.id) ?? p.gigling.name]),
  );

  return (
    <div className="w-full h-full flex flex-col bg-screen font-pixel relative overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-3 py-2 border-b border-ink-muted">
        <span className="text-[13px] sm:text-[9px] text-highlight uppercase truncate">
          {race?.name ?? `Race #${raceId.slice(-6)}`}
        </span>
        <div className="flex items-center gap-2">
          {status && (
            <span className="text-[12px] sm:text-[7px] text-ink-muted">
              {status === "resolved" ? (isReplay && sceneActive ? "REPLAY" : "FINISHED") : statusLabel(status)}
            </span>
          )}
        </div>
      </div>

      {/* Item event toasts */}
      <ItemEventToast events={items} />

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        {(state === "loading" || state === "error") && (
          <div className={`flex h-full items-center justify-center text-[12px] sm:text-[7px] text-ink-muted ${state === "loading" ? "motion-safe:animate-pulse" : ""}`}>
            {state === "loading" || isReconnecting ? "TUNING IN…" : "CONNECTION ERROR"}
          </div>
        )}

        {/* Dev replay debug overlay — always show log when requested */}
        {showDebugLog && state === "ready" && (
          <div className="absolute bottom-10 left-0 right-0 max-h-32 overflow-y-auto bg-black/80 border-t border-ink-muted/20 px-1 py-1 font-mono pointer-events-none">
            {debugLog.slice(-20).map((entry, i) => (
              <div key={i} className="flex gap-1 text-[7px] leading-[1.4] break-all">
                <span className="flex-shrink-0 text-ink-muted/60">{entry.ts.slice(6)}</span>
                <span className="text-ink-muted">{entry.msg}</span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        )}

        {state === "ready" && race && status === "open" && (
          <div className="flex flex-col h-full">
            <div className="flex-shrink-0 flex items-center justify-between px-3 py-1.5 border-b border-ink-muted/30">
              <span className="text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse">
                WAITING FOR PLAYERS
              </span>
              <span className="text-[12px] sm:text-[7px] text-ink-muted">
                {race.participantCount}/{race.fieldSize ?? "?"} JOINED
              </span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {race.participants.length === 0 && (
                <div className="flex items-center justify-center h-full text-[12px] sm:text-[7px] text-ink-muted">
                  No participants yet
                </div>
              )}
              {race.participants.map((p, i) => {
                const username = playerNameFor(p.gigling.id);
                return (
                  <div
                    key={p.gigling.id}
                    className="flex items-center gap-2 px-3 py-1.5 border-b border-ink-muted/20"
                  >
                    <span className="text-[12px] sm:text-[7px] text-ink-muted w-4 text-right shrink-0">
                      {i + 1}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] sm:text-[9px] text-ink truncate">
                        {username ?? p.gigling.name}
                      </span>
                      {username && (
                        <span className="block text-[10px] sm:text-[6px] text-ink-muted truncate">
                          {p.gigling.name}
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] sm:text-[6px] text-ink-muted uppercase shrink-0">
                      {p.gigling.rarity}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex-shrink-0 border-t border-ink-muted/30 px-3 py-2 flex flex-col gap-1">
              {leaveError && (
                <div className="text-[10px] sm:text-[6px] text-red-400 text-center" style={{ wordBreak: "break-word" }}>
                  {leaveError}
                </div>
              )}
              {onJoinRace && status === "open" && !playerPetId ? (
                <>
                  <button
                    onClick={() => { playSfx("confirm"); onJoinRace(); }}
                    className="w-full py-2 text-[13px] sm:text-[9px] text-white uppercase tracking-wider border border-highlight bg-highlight"
                  >
                    JOIN RACE
                  </button>
                  {onBack && (
                    <button
                      onClick={() => { playSfx("back"); onBack(); }}
                      className="w-full py-1.5 text-[13px] sm:text-[9px] text-ink-muted uppercase tracking-widest border border-ink-muted/40"
                    >
                      BACK
                    </button>
                  )}
                </>
              ) : onLeaveRace && playerPetId && status === "open" ? (
                <>
                  {leaveDisabledReason && (
                    <div className="text-[10px] sm:text-[6px] text-ink-muted text-center" style={{ wordBreak: "break-word" }}>
                      {leaveDisabledReason}
                    </div>
                  )}
                  <button
                    onClick={() => { playSfx("back"); void onLeaveRace(); }}
                    disabled={leaveState === "pending" || !!leaveDisabledReason}
                    className="w-full py-1.5 text-[13px] sm:text-[9px] text-ink-muted uppercase tracking-widest border border-ink-muted/40 disabled:opacity-40"
                  >
                    {leaveState === "pending" ? "LEAVING…" : "LEAVE RACE"}
                  </button>
                </>
              ) : onBack ? (
                <button
                  onClick={() => { playSfx("back"); onBack(); }}
                  className="w-full py-1.5 text-[13px] sm:text-[9px] text-ink-muted uppercase tracking-widest border border-ink-muted/40"
                >
                  BACK
                </button>
              ) : null}
            </div>
          </div>
        )}

        {/* Fetching tick data or replaying animation — shown as soon as fetch starts,
            before standings, so the user sees the race play out even when open→resolved
            happens in a single poll cycle. The finished scene is held briefly (giglings
            stopped at the line) before the standings. */}
        {sceneActive && race && (
          <div className="relative h-full">
            {(animState ?? preRaceAnimState)
              ? <RaceTrack participants={race.participants} animState={animState ?? preRaceAnimState!} knownNames={knownNames} playerPetId={playerPetId} isReplay={isReplay} raceTemp={race.raceTemp} raceId={raceId} navRef={liveRaceNavRef} hudRef={liveRaceHudRef} frozen={loadingLabel !== null || paused} />
              : (
                <div className="flex flex-col h-full items-center justify-center gap-2">
                  <span className="text-[12px] sm:text-[7px] text-ink-muted motion-safe:animate-pulse font-pixel">
                    {isReplay ? "REPLAYING…" : "RACE IN PROGRESS…"}
                  </span>
                </div>
              )}
            {paused && canPauseReplay && (
              <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none px-4">
                <div className="border-2 border-highlight bg-black/85 shadow-[4px_4px_0_rgba(0,0,0,0.9)] px-5 py-4">
                  <span className="block text-center text-[16px] sm:text-[10px] text-white uppercase tracking-[0.2em] font-pixel">
                    PAUSED
                  </span>
                </div>
              </div>
            )}
            {loadingLabel && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 px-4">
                <div className="border-2 border-highlight bg-black/90 shadow-[4px_4px_0_rgba(0,0,0,0.9)] px-5 py-4 max-w-[90%]">
                  <span className="block text-center text-[14px] sm:text-[9px] text-white uppercase tracking-[0.2em] motion-safe:animate-pulse font-pixel leading-relaxed">
                    {loadingLabel}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {state === "ready" && race && !animFetching &&
         ((done && standingsReady) || (!animState && (status === "resolved" || status === "cancelled"))) && (
          <FinalStandings
            standings={race.result?.standings ?? []}
            resolvePlayerName={playerNameFor}
            cancelled={status === "cancelled"}
          />
        )}
      </div>

      <div
        className="flex-shrink-0 border-t border-ink-muted px-2 py-2 text-ink-muted text-center whitespace-nowrap overflow-hidden"
        style={{ fontSize: "clamp(5px, 1.75vw, 7px)" }}
      >
        ↑↓ MOVE &nbsp; SELECT HUD &nbsp;{canPauseReplay ? " START PAUSE  " : ""} B BACK
      </div>
    </div>
  );
}
