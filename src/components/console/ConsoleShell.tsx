"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, useEffect, useLayoutEffect, useRef } from "react";
import { navReducer } from "../../lib/nav/navReducer";
import type { NavState, InputIntent, ScreenId } from "../../lib/nav/intents";
import { MENU_ENTRIES } from "../../lib/config/menu";
import { LocalPreferenceStore } from "../../lib/prefs/PreferenceStore";
import { useConsoleInput } from "../../hooks/useConsoleInput";
import { useSound } from "../../hooks/useSound";
import { useBackgroundMusic } from "../../hooks/useBackgroundMusic";
import { useTheme } from "../../hooks/useTheme";
import { musicContextFor } from "../../lib/sound/musicContext";
import type { RacePhase } from "../../lib/sound/musicContext";
import { Chassis } from "./Chassis";
import { BootSequence } from "./BootSequence";
import { HomeScreen } from "./screens/HomeScreen";
import { ComingSoonScreen } from "./screens/ComingSoonScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { SpectatorMenuScreen } from "./screens/SpectatorMenuScreen";
import { RaceListScreen } from "./screens/RaceListScreen";
import { LiveRaceScreen } from "./screens/LiveRaceScreen";
import { RosterScreen } from "./screens/RosterScreen";
import { GiglingDetailScreen } from "./screens/GiglingDetailScreen";
import { LeaderboardScreen } from "./screens/LeaderboardScreen";
import type { Gigling } from "../../lib/racing/types";
import { HttpRacingApiClient } from "../../lib/racing/RacingApiClient";
import { GigaSocketRaceSocket } from "../../lib/racing/RaceSocket";

// Wallet boundary — lazily loaded so spectator/boot paths never load wallet code
const PlayerSection = dynamic(
  () => import("./PlayerSection").then((m) => ({ default: m.PlayerSection })),
  { ssr: false },
);

const prefs = new LocalPreferenceStore();
const apiClient = new HttpRacingApiClient();
const raceSocket = new GigaSocketRaceSocket();

const HOME_DESTINATIONS = MENU_ENTRIES.map((e) => e.destination);

const SPECTATOR_DESTINATIONS: ScreenId[] = ["race-list", "replay-list", "roster", "leaderboard"];
const PLAYER_DESTINATIONS: ScreenId[] = ["join-race", "my-giglings", "my-replays", "claims"];

function screenDefaults(screen: ScreenId): Pick<NavState, "focusCount" | "destinations"> {
  if (screen === "home") return { focusCount: MENU_ENTRIES.length, destinations: HOME_DESTINATIONS };
  if (screen === "settings") return { focusCount: 5, destinations: [] };
  if (screen === "spectator-menu") return { focusCount: SPECTATOR_DESTINATIONS.length, destinations: SPECTATOR_DESTINATIONS };
  if (screen === "player-menu") return { focusCount: PLAYER_DESTINATIONS.length, destinations: PLAYER_DESTINATIONS };
  return { focusCount: 1, destinations: [] };
}

const INITIAL_NAV: NavState = {
  screen: "home",
  stack: [],
  focusIndex: 0,
  ...screenDefaults("home"),
  savedFoci: [],
};

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reducedMotion;
}

type AppState = "title" | "booting" | "ready";

export function ConsoleShell() {
  const [appState, setAppState] = useState<AppState>("title");
  const [navState, setNavState] = useState<NavState>(INITIAL_NAV);
  const { unlock, play } = useSound(prefs);
  const { unlock: unlockMusic, setContext: setMusicContext } = useBackgroundMusic(prefs);
  const { theme, toggle: toggleTheme } = useTheme(prefs);
  const reducedMotion = useReducedMotion();
  const [soundState, setSoundState] = useState(() => prefs.read().sound);
  const [racePhase, setRacePhase] = useState<RacePhase>("menu");
  const [racePaused, setRacePaused] = useState(false);
  const [selectedRaceId, setSelectedRaceId] = useState<string | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [selectedGigling, setSelectedGigling] = useState<Gigling | null>(null);
  const [rosterAddress, setRosterAddress] = useState("");
  const raceIdsRef = useRef<string[]>([]);

  // Handle "PRESS START" — unlocks audio then starts boot animation
  const handleStart = useCallback(() => {
    setAppState("booting");
    unlock(); // fire-and-forget; boot SFX queued and drains when load() completes
    unlockMusic(); // fire-and-forget; music starts once unlocked + buffer loaded
  }, [unlock, unlockMusic]);

  // Listen for any keypress or click on the title screen
  useEffect(() => {
    if (appState !== "title") return;
    const handler = () => handleStart();
    window.addEventListener("keydown", handler, { once: true });
    return () => window.removeEventListener("keydown", handler);
  }, [appState, handleStart]);

  // Core nav dispatch — patches focusCount/destinations on screen transitions
  const dispatch = useCallback((intent: InputIntent) => {
    setNavState((prev) => {
      const next = navReducer(prev, intent);
      if (next.screen !== prev.screen) {
        return { ...next, ...screenDefaults(next.screen) };
      }
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback(
    (delta: number) => {
      const current = prefs.read().sound;
      const next = Math.min(1, Math.max(0, Math.round((current.volume + delta) * 10) / 10));
      const newSound = { ...current, volume: next };
      prefs.write({ sound: newSound });
      setSoundState(newSound);
      play("navigate");
    },
    [play]
  );

  const handleToggleMute = useCallback(() => {
    const current = prefs.read().sound;
    const newSound = { ...current, muted: !current.muted };
    prefs.write({ sound: newSound });
    setSoundState(newSound);
    play("confirm");
  }, [play]);

  const handleToggleMusicMute = useCallback(() => {
    const current = prefs.read().sound;
    const newSound = { ...current, musicMuted: !current.musicMuted };
    prefs.write({ sound: newSound });
    setSoundState(newSound);
    play("confirm");
  }, [play]);

  const handleMusicVolumeChange = useCallback(
    (delta: number) => {
      const current = prefs.read().sound;
      const next = Math.min(1, Math.max(0, Math.round((current.musicVolume + delta) * 10) / 10));
      const newSound = { ...current, musicVolume: next };
      prefs.write({ sound: newSound });
      setSoundState(newSound);
      play("navigate");
    },
    [play]
  );

  // Sync music context; music only plays after boot completes (appState === "ready")
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (navState.screen !== "live-race") setRacePhase("menu");
    if (appState !== "ready") {
      setMusicContext(null);
      return;
    }
    // Pausing a replay silences the music until it resumes.
    setMusicContext(racePaused ? null : musicContextFor(navState.screen, racePhase));
  }, [appState, navState.screen, racePhase, racePaused, setMusicContext]);

  const navRef = useRef(navState);
  useLayoutEffect(() => { navRef.current = navState; });

  const handleIntent = useCallback(
    (intent: InputIntent) => {
      const { screen, focusIndex } = navRef.current;

      if (screen === "join-race" && intent === "A") {
        joinRaceActionRef.current?.();
        return;
      }

      if (screen === "live-race" && (intent === "Up" || intent === "Down")) {
        play("navigate");
        liveRaceNavRef.current?.(intent);
        return;
      }

      if (screen === "join-race" && joinRaceCloseRef.current) {
        // Modal is open — route all modal navigation locally; don't touch global focusIndex
        if (intent === "Up" || intent === "Down") {
          play("navigate");
          joinRaceNavRef.current?.(intent);
          return;
        }
        if (intent === "B") {
          play("back");
          joinRaceCloseRef.current();
          return;
        }
      }

      // START = pause/unpause, but ONLY while a replay is playing. It no longer opens
      // Settings (Settings is reachable from the Home menu).
      if (intent === "Start") {
        if (screen === "live-race" && liveRacePauseRef.current) {
          play("confirm");
          liveRacePauseRef.current();
        }
        return;
      }

      // SELECT = toggle the race HUD while watching a race (no theme cycling anymore)
      if (intent === "Select") {
        if (screen === "live-race") {
          play("navigate");
          liveRaceHudRef.current?.();
        }
        return;
      }

      if ((screen === "race-list" || screen === "replay-list" || screen === "my-replays") && intent === "A") {
        const raceId = raceIdsRef.current[focusIndex];
        if (raceId) {
          setSelectedRaceId(raceId);
          setSelectedPetId(null); // spectator/replay entry — never the player path (no LEAVE RACE)
          play("confirm");
          setNavState((prev) => ({
            ...prev,
            screen: "live-race",
            stack: [...prev.stack, prev.screen],
            savedFoci: [...prev.savedFoci, prev.focusIndex],
            focusIndex: 0,
            focusCount: 1,
            destinations: [],
          }));
        }
        return;
      }

      if (screen === "leaderboard" && intent === "A") {
        leaderboardActionRef.current?.();
        return;
      }

      if (screen === "roster" && intent === "A") {
        rosterActionRef.current?.();
        return;
      }

      if (screen === "settings") {
        if (intent === "A") {
          play("confirm");
          if (focusIndex === 0) toggleTheme();
          else if (focusIndex === 1) handleToggleMusicMute();
          else if (focusIndex === 2) handleMusicVolumeChange(0.1);
          else if (focusIndex === 3) handleToggleMute();
          else if (focusIndex === 4) handleVolumeChange(0.1);
          return;
        }
        if (intent === "Right" && focusIndex === 2) { handleMusicVolumeChange(0.1); return; }
        if (intent === "Left"  && focusIndex === 2) { handleMusicVolumeChange(-0.1); return; }
        if (intent === "Right" && focusIndex === 4) { handleVolumeChange(0.1); return; }
        if (intent === "Left"  && focusIndex === 4) { handleVolumeChange(-0.1); return; }
      }

      if (intent === "Up" || intent === "Down") play("navigate");
      else if (intent === "A") play("confirm");
      else if (intent === "B") play("back");

      dispatch(intent);
    },
    [play, toggleTheme, handleToggleMute, handleToggleMusicMute, handleVolumeChange, handleMusicVolumeChange, dispatch]
  );

  // useConsoleInput is active only after boot (title screen uses its own listeners)
  const { buttonHandlers } = useConsoleInput(
    appState === "ready" ? handleIntent : () => {},
    undefined
  );

  const handlePlayerFocusCountChange = useCallback((count: number, resetIndex?: number) => {
    setNavState((prev) => ({
      ...prev,
      focusCount: count,
      ...(resetIndex !== undefined ? { focusIndex: resetIndex } : {}),
    }));
  }, []);

  // Stable callbacks for RaceListScreen. An inline arrow here would be a new
  // identity every render → RaceListScreen's effect (which depends on it) would
  // run every render and setState, causing an infinite render loop. The screen +
  // unchanged-count guards also make the setState a no-op when nothing changed.
  const handleRaceListFocusCountChange = useCallback((count: number) => {
    setNavState((prev) =>
      (prev.screen === "race-list" || prev.screen === "replay-list" || prev.screen === "leaderboard" || prev.screen === "roster") && prev.focusCount !== count
        ? { ...prev, focusCount: count }
        : prev,
    );
  }, []);

  const handleRaceIdsChange = useCallback((ids: string[]) => {
    raceIdsRef.current = ids;
  }, []);

  const leaderboardActionRef = useRef<(() => void) | null>(null);
  const rosterActionRef = useRef<(() => void) | null>(null);
  const joinRaceActionRef = useRef<(() => void) | null>(null);
  const joinRaceCloseRef = useRef<(() => void) | null>(null);
  const joinRaceNavRef = useRef<((intent: "Up" | "Down") => void) | null>(null);
  const liveRaceNavRef = useRef<((intent: "Up" | "Down") => void) | null>(null);
  const liveRaceHudRef = useRef<(() => void) | null>(null);
  const liveRacePauseRef = useRef<(() => void) | null>(null);

  const selectMenuItem = useCallback((index: number) => {
    play("confirm");
    setNavState((prev) => {
      const withFocus = { ...prev, focusIndex: index };
      const next = navReducer(withFocus, "A");
      if (next.screen !== prev.screen) {
        return { ...next, ...screenDefaults(next.screen) };
      }
      return next;
    });
  }, [play]);

  const navigateToLiveRace = useCallback((raceId: string, petId: string) => {
    setSelectedRaceId(raceId);
    setSelectedPetId(petId);
    setNavState((prev) => ({
      ...prev,
      screen: "live-race",
      stack: [...prev.stack, prev.screen],
      savedFoci: [...prev.savedFoci, prev.focusIndex],
      focusIndex: 0,
      focusCount: 1,
      destinations: [],
    }));
  }, []);

  const comingSoonEntry =
    navState.screen === "coming-soon"
      ? MENU_ENTRIES[navState.savedFoci[navState.savedFoci.length - 1] ?? 0]
      : null;

  const renderScreen = () => {
    if (appState === "title") {
      return (
        <div
          className="w-full h-full flex flex-col items-center justify-center bg-screen font-pixel cursor-pointer select-none"
          onClick={handleStart}
        >
          <div className="text-highlight text-[24px] sm:text-[18px] mb-8 tracking-widest text-center">
            GIGLINGPOCKET
          </div>
          <div className="text-ink text-[13px] sm:text-[9px] motion-safe:animate-pulse tracking-widest">
            PRESS START
          </div>
        </div>
      );
    }

    if (appState === "booting") {
      return (
        <BootSequence
          onComplete={() => setAppState("ready")}
          playSfx={play}
          reducedMotion={reducedMotion}
        />
      );
    }

    switch (navState.screen) {
      case "home":
        return <HomeScreen focusIndex={navState.focusIndex} onSelect={selectMenuItem} />;

      case "coming-soon":
        return (
          <ComingSoonScreen modeName={comingSoonEntry?.label ?? "Mode"} />
        );

      case "settings":
        return (
          <SettingsScreen
            focusIndex={navState.focusIndex}
            theme={theme}
            sound={soundState}
            onToggleTheme={toggleTheme}
            onToggleMusicMute={handleToggleMusicMute}
            onMusicVolumeUp={() => handleMusicVolumeChange(0.1)}
            onMusicVolumeDown={() => handleMusicVolumeChange(-0.1)}
            onToggleMute={handleToggleMute}
            onVolumeUp={() => handleVolumeChange(0.1)}
            onVolumeDown={() => handleVolumeChange(-0.1)}
          />
        );

      case "spectator-menu":
        return <SpectatorMenuScreen focusIndex={navState.focusIndex} onSelect={selectMenuItem} />;

      case "race-list":
      case "replay-list": {
        const selectRace = (raceId: string) => {
          setSelectedRaceId(raceId);
          play("confirm");
          setNavState((prev) => ({
            ...prev,
            screen: "live-race",
            stack: [...prev.stack, prev.screen],
            savedFoci: [...prev.savedFoci, prev.focusIndex],
            focusIndex: 0,
            focusCount: 1,
            destinations: [],
          }));
        };
        return (
          <RaceListScreen
            focusIndex={navState.focusIndex}
            apiClient={apiClient}
            socket={raceSocket}
            mode={navState.screen === "replay-list" ? "replays" : "live"}
            title={navState.screen === "replay-list" ? "Last Races" : undefined}
            limit={navState.screen === "replay-list" ? 50 : undefined}
            onFocusCountChange={handleRaceListFocusCountChange}
            onRaceIdsChange={handleRaceIdsChange}
            onSelectRace={selectRace}
          />
        );
      }

      case "roster":
        return (
          <RosterScreen
            focusIndex={navState.focusIndex}
            apiClient={apiClient}
            onFocusCountChange={handleRaceListFocusCountChange}
            actionRef={rosterActionRef}
            initialAddress={rosterAddress}
            onAddressChange={setRosterAddress}
            onSelectGigling={(gigling) => {
              setSelectedGigling(gigling);
              play("confirm");
              setNavState((prev) => ({
                ...prev,
                screen: "gigling-detail",
                stack: [...prev.stack, prev.screen],
                savedFoci: [...prev.savedFoci, prev.focusIndex],
                focusIndex: 0,
                focusCount: 1,
                destinations: [],
              }));
            }}
          />
        );

      case "gigling-detail":
        return selectedGigling ? (
          <GiglingDetailScreen gigling={selectedGigling} apiClient={apiClient} />
        ) : (
          <HomeScreen focusIndex={0} />
        );

      case "leaderboard":
        return (
          <LeaderboardScreen
            focusIndex={navState.focusIndex}
            apiClient={apiClient}
            onFocusCountChange={handleRaceListFocusCountChange}
            actionRef={leaderboardActionRef}
            onSelectGigling={(gigling) => {
              setSelectedGigling(gigling);
              play("confirm");
              setNavState((prev) => ({
                ...prev,
                screen: "gigling-detail",
                stack: [...prev.stack, prev.screen],
                savedFoci: [...prev.savedFoci, prev.focusIndex],
                focusIndex: 0,
                focusCount: 1,
                destinations: [],
              }));
            }}
          />
        );

      case "live-race":
        // Player path (joined a race) — route through PlayerSection so chainClient is available
        if (selectedPetId) {
          return (
            <PlayerSection
              screen="live-race"
              focusIndex={navState.focusIndex}
              play={play}
              apiClient={apiClient}
              socket={raceSocket}
              onNavigateToLiveRace={navigateToLiveRace}
              onFocusCountChange={handlePlayerFocusCountChange}
              onSelectMenuItem={selectMenuItem}
              joinRaceActionRef={joinRaceActionRef}
              joinRaceCloseRef={joinRaceCloseRef}
              liveRaceNavRef={liveRaceNavRef}
              liveRaceHudRef={liveRaceHudRef}
              selectedRaceId={selectedRaceId}
              selectedPetId={selectedPetId}
              onBack={() => dispatch("B")}
              onPhaseChange={setRacePhase}
            />
          );
        }
        // Spectator path (watching from race-list / replays) — no wallet needed
        return (
          <LiveRaceScreen
            raceId={selectedRaceId ?? ""}
            apiClient={apiClient}
            socket={raceSocket}
            playSfx={play}
            onBack={() => dispatch("B")}
            liveRaceNavRef={liveRaceNavRef}
            liveRaceHudRef={liveRaceHudRef}
            liveRacePauseRef={liveRacePauseRef}
            onPausedChange={setRacePaused}
            onPhaseChange={setRacePhase}
          />
        );

      case "player-menu":
      case "my-giglings":
      case "my-replays":
      case "join-race":
      case "claims":
        return (
          <PlayerSection
            screen={navState.screen}
            focusIndex={navState.focusIndex}
            play={play}
            apiClient={apiClient}
            socket={raceSocket}
            onNavigateToLiveRace={navigateToLiveRace}
            onFocusCountChange={handlePlayerFocusCountChange}
            onRaceIdsChange={handleRaceIdsChange}
            onSelectMenuItem={selectMenuItem}
            joinRaceActionRef={joinRaceActionRef}
            joinRaceCloseRef={joinRaceCloseRef}
            joinRaceNavRef={joinRaceNavRef}
            onPhaseChange={setRacePhase}
          />
        );

      default:
        return <HomeScreen focusIndex={navState.focusIndex} />;
    }
  };

  // On-screen buttons work only when ready; title screen uses click on the div
  const activeHandlers = appState === "ready" ? buttonHandlers : {
    up: () => {}, down: () => {}, left: () => {}, right: () => {},
    a: handleStart, b: () => {}, start: handleStart, select: () => {},
  };

  return <Chassis buttonHandlers={activeHandlers} theme={theme}>{renderScreen()}</Chassis>;
}
