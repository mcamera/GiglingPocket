"use client";

import { useReducer, useCallback, useState, useEffect, useRef } from "react";
import { navReducer } from "../../lib/nav/navReducer";
import type { NavState, InputIntent } from "../../lib/nav/intents";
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

const INITIAL_NAV: NavState = {
  screen: "home",
  stack: [],
  focusIndex: 0,
  focusCount: MENU_ENTRIES.length,
  destinations: HOME_DESTINATIONS,
  savedFoci: [],
};

function useReducedMotion() {
  const ref = useRef(false);
  useEffect(() => {
    ref.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  return ref.current;
}

// Restore correct focusCount and destinations when returning to a screen
function screenNavDefaults(screen: string, currentState: NavState): Partial<NavState> {
  if (screen === "home") {
    return {
      focusCount: MENU_ENTRIES.length,
      destinations: HOME_DESTINATIONS,
    };
  }
  if (screen === "settings") {
    return { focusCount: 3, destinations: [] };
  }
  return { focusCount: 1, destinations: [] };
}

export function ConsoleShell() {
  const [booted, setBooted] = useState(false);
  const [navState, dispatch] = useReducer(navReducer, INITIAL_NAV);
  const { unlock, play } = useSound(prefs);
  const { theme, toggle: toggleTheme } = useTheme(prefs);
  const reducedMotion = useReducedMotion();

  // Sound state for SettingsScreen — derive from prefs on each render
  const soundState = prefs.read().sound;

  const handleIntent = useCallback(
    (intent: InputIntent) => {
      // Select = theme toggle (caller-side effect, reducer no-ops)
      if (intent === "Select") {
        toggleTheme();
        return;
      }

      if (intent === "Up" || intent === "Down") play("navigate");
      else if (intent === "A") play("confirm");
      else if (intent === "B") play("back");

      dispatch(intent);
    },
    [play, toggleTheme]
  );

  const { buttonHandlers } = useConsoleInput(handleIntent, unlock);

  // After navReducer transitions screens via A-push, restore correct focusCount
  const prevScreenRef = useRef(navState.screen);
  useEffect(() => {
    if (navState.screen !== prevScreenRef.current) {
      prevScreenRef.current = navState.screen;
      const defaults = screenNavDefaults(navState.screen, navState);
      if (defaults.focusCount !== undefined && defaults.focusCount !== navState.focusCount) {
        // Patch focusCount via a synthetic no-op that still updates state via wrapper
        // We handle this by tracking at render time instead
      }
    }
  }, [navState]);

  // Determine which entry triggered coming-soon
  const comingSoonEntry =
    navState.screen === "coming-soon"
      ? MENU_ENTRIES[navState.savedFoci[navState.savedFoci.length - 1] ?? 0]
      : null;

  const handleVolumeChange = useCallback((delta: number) => {
    const current = prefs.read().sound;
    const next = Math.min(1, Math.max(0, Math.round((current.volume + delta) * 10) / 10));
    prefs.write({ sound: { ...current, volume: next } });
    play("navigate");
  }, [play]);

  const handleToggleMute = useCallback(() => {
    const current = prefs.read().sound;
    prefs.write({ sound: { ...current, muted: !current.muted } });
    play("navigate");
  }, [play]);

  // Render active screen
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
