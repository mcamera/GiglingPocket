"use client";

import { useState, useCallback } from "react";
import type { ThemeId } from "../lib/theme/theme";
import { applyTheme, toggleTheme, persistTheme } from "../lib/theme/theme";
import type { PreferenceStore } from "../lib/prefs/PreferenceStore";

export function useTheme(prefs: PreferenceStore) {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const stored = prefs.read().theme;
    applyTheme(stored);
    return stored;
  });

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = toggleTheme(current);
      applyTheme(next);
      persistTheme(next, (patch) => prefs.write(patch));
      return next;
    });
  }, [prefs]);

  return { theme, toggle };
}
