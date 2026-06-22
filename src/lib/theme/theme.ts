import type { StoredPrefs } from "../prefs/PreferenceStore";

export type ThemeId = "gbc" | "16bit" | "dmg";

/** Cycle order for the single THEME control: gbc → 16bit → dmg → gbc. */
export const THEME_CYCLE: readonly ThemeId[] = ["gbc", "16bit", "dmg"] as const;

export function applyTheme(theme: ThemeId): void {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", theme);
  }
}

export function persistTheme(theme: ThemeId, write: (patch: Partial<StoredPrefs>) => void): void {
  write({ theme });
}

export function cycleTheme(current: ThemeId): ThemeId {
  const i = THEME_CYCLE.indexOf(current);
  // Unknown current → start the cycle from the default (gbc).
  return THEME_CYCLE[(i + 1) % THEME_CYCLE.length];
}

/** Inline script content for pre-hydration theme application (no flash). */
export const PRE_HYDRATION_SCRIPT = `
(function(){
  var theme = 'gbc';
  try {
    var raw = localStorage.getItem('gp.prefs');
    if (raw) {
      var prefs = JSON.parse(raw);
      if (prefs && (prefs.theme === 'gbc' || prefs.theme === '16bit' || prefs.theme === 'dmg')) {
        theme = prefs.theme;
      }
    }
  } catch(e) {}
  document.documentElement.setAttribute('data-theme', theme);
})();
`.trim();
