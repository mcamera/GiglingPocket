"use client";

import { useCallback, useState, useEffect, useRef } from "react";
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
  const ref = useRef(false);
  useEffect(() => {
    ref.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  return ref.current;
}

export function ConsoleShell() {
  const [booted, setBooted] = useState(false);
  const [navState, setNavState] = useState<NavState>(INITIAL_NAV);
  const { unlock, play } = useSound(prefs);
  const { theme, toggle: toggleTheme } = useTheme(prefs);
  const reducedMotion = useReducedMotion();

  const [soundState, setSoundState] = useState(() => prefs.read().sound);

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

  // Sound/pref helpers defined before handleIntent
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

  // Ref so handleIntent always sees fresh navState without re-creating on every render
  const navRef = useRef(navState);
  navRef.current = navState;

  const handleIntent = useCallback(
    (intent: InputIntent) => {
      const { screen, focusIndex } = navRef.current;

      if (screen === "settings") {
        // THEME=0  MUTE=1  VOLUME=2
        if (intent === "A") {
          play("confirm");
          if (focusIndex === 0) toggleTheme();
          else if (focusIndex === 1) handleToggleMute();
          else if (focusIndex === 2) handleVolumeChange(0.1);
          return;
        }
        if (intent === "Right" && focusIndex === 2) { handleVolumeChange(0.1); return; }
        if (intent === "Left"  && focusIndex === 2) { handleVolumeChange(-0.1); return; }
        // Select only works on THEME row
        if (intent === "Select") {
          if (focusIndex === 0) toggleTheme();
          return;
        }
      } else {
        if (intent === "Select") return; // no-op outside settings
      }

      if (intent === "Up" || intent === "Down") play("navigate");
      else if (intent === "A") play("confirm");
      else if (intent === "B") play("back");

      dispatch(intent);
    },
    [play, toggleTheme, handleToggleMute, handleVolumeChange, dispatch]
  );

  const { buttonHandlers } = useConsoleInput(handleIntent, unlock);

  // Determine which entry triggered coming-soon
  const comingSoonEntry =
    navState.screen === "coming-soon"
      ? MENU_ENTRIES[navState.savedFoci[navState.savedFoci.length - 1] ?? 0]
      : null;

  const renderScreen = () => {
    if (!booted) {
      return (
        <BootSequence
          onComplete={() => setBooted(true)}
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
          <ComingSoonScreen
            modeName={comingSoonEntry?.label ?? "Mode"}
            onBack={() => dispatch("B")}
          />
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

  return <Chassis buttonHandlers={buttonHandlers}>{renderScreen()}</Chassis>;
}
