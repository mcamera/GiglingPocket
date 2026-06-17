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

// Correct focusCount and destinations per screen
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

  // Derive sound state from prefs on each render so SettingsScreen stays fresh
  const soundState = prefs.read().sound;

  // Dispatch via useState so we can patch focusCount/destinations on screen transitions
  const dispatch = useCallback((intent: InputIntent) => {
    setNavState((prev) => {
      const next = navReducer(prev, intent);
      if (next.screen !== prev.screen) {
        return { ...next, ...screenDefaults(next.screen) };
      }
      return next;
    });
  }, []);

  const handleIntent = useCallback(
    (intent: InputIntent) => {
      if (intent === "Select") {
        toggleTheme();
        return;
      }
      if (intent === "Up" || intent === "Down") play("navigate");
      else if (intent === "A") play("confirm");
      else if (intent === "B") play("back");
      dispatch(intent);
    },
    [play, toggleTheme, dispatch]
  );

  const { buttonHandlers } = useConsoleInput(handleIntent, unlock);

  const handleVolumeChange = useCallback(
    (delta: number) => {
      const current = prefs.read().sound;
      const next = Math.min(1, Math.max(0, Math.round((current.volume + delta) * 10) / 10));
      prefs.write({ sound: { ...current, volume: next } });
      play("navigate");
    },
    [play]
  );

  const handleToggleMute = useCallback(() => {
    const current = prefs.read().sound;
    prefs.write({ sound: { ...current, muted: !current.muted } });
    play("navigate");
  }, [play]);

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
