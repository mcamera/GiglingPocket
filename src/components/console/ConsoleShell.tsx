"use client";

import { useCallback, useState, useEffect, useLayoutEffect, useRef } from "react";
import { navReducer } from "../../lib/nav/navReducer";
import type { NavState, InputIntent, ScreenId } from "../../lib/nav/intents";
import { MENU_ENTRIES } from "../../lib/config/menu";
import { LocalPreferenceStore } from "../../lib/prefs/PreferenceStore";
import { useConsoleInput } from "../../hooks/useConsoleInput";
import { useSound } from "../../hooks/useSound";
import { useTheme } from "../../hooks/useTheme";
import { Chassis } from "./Chassis";
import { BootSequence } from "./BootSequence";
import { HomeScreen } from "./screens/HomeScreen";
import { ComingSoonScreen } from "./screens/ComingSoonScreen";
import { SettingsScreen } from "./screens/SettingsScreen";

const prefs = new LocalPreferenceStore();

const HOME_DESTINATIONS = MENU_ENTRIES.map((e) => e.destination);

function screenDefaults(screen: ScreenId): Pick<NavState, "focusCount" | "destinations"> {
  if (screen === "home") return { focusCount: MENU_ENTRIES.length, destinations: HOME_DESTINATIONS };
  if (screen === "settings") return { focusCount: 3, destinations: [] };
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
  const { theme, toggle: toggleTheme } = useTheme(prefs);
  const reducedMotion = useReducedMotion();
  const [soundState, setSoundState] = useState(() => prefs.read().sound);

  // Handle "PRESS START" — unlocks audio then starts boot animation
  const handleStart = useCallback(() => {
    setAppState("booting");
    unlock(); // fire-and-forget; boot SFX queued and drains when load() completes
  }, [unlock]);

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

  const navRef = useRef(navState);
  useLayoutEffect(() => { navRef.current = navState; });

  const handleIntent = useCallback(
    (intent: InputIntent) => {
      const { screen, focusIndex } = navRef.current;

      if (screen === "settings") {
        if (intent === "A") {
          play("confirm");
          if (focusIndex === 0) toggleTheme();
          else if (focusIndex === 1) handleToggleMute();
          else if (focusIndex === 2) handleVolumeChange(0.1);
          return;
        }
        if (intent === "Right" && focusIndex === 2) { handleVolumeChange(0.1); return; }
        if (intent === "Left"  && focusIndex === 2) { handleVolumeChange(-0.1); return; }
        if (intent === "Select") {
          if (focusIndex === 0) toggleTheme();
          return;
        }
      } else {
        if (intent === "Select") return;
      }

      if (intent === "Up" || intent === "Down") play("navigate");
      else if (intent === "A") play("confirm");
      else if (intent === "B") play("back");

      dispatch(intent);
    },
    [play, toggleTheme, handleToggleMute, handleVolumeChange, dispatch]
  );

  // useConsoleInput is active only after boot (title screen uses its own listeners)
  const { buttonHandlers } = useConsoleInput(
    appState === "ready" ? handleIntent : () => {},
    undefined
  );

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
          <div className="text-highlight text-[14px] sm:text-[10px] mb-8 tracking-widest text-center">
            GIGLINGPOCKET
          </div>
          <div className="text-ink text-[10px] sm:text-[7px] motion-safe:animate-pulse tracking-widest">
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
        return <HomeScreen focusIndex={navState.focusIndex} />;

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
            onToggleMute={handleToggleMute}
            onVolumeUp={() => handleVolumeChange(0.1)}
            onVolumeDown={() => handleVolumeChange(-0.1)}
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

  return <Chassis buttonHandlers={activeHandlers}>{renderScreen()}</Chassis>;
}
