import type { StoredPrefs } from "../prefs/PreferenceStore";

export type ThemeId = "16bit" | "dmg";

export function applyTheme(theme: ThemeId): void {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", theme);
  }
}

export function persistTheme(theme: ThemeId, write: (patch: Partial<StoredPrefs>) => void): void {
  write({ theme });
}

export function toggleTheme(current: ThemeId): ThemeId {
  return current === "16bit" ? "dmg" : "16bit";
}

/** Inline script content for pre-hydration theme application (no flash). */
export const PRE_HYDRATION_SCRIPT = `
(function(){
  try {
    var raw = localStorage.getItem('gp.prefs');
    if (raw) {
      var prefs = JSON.parse(raw);
      if (prefs && (prefs.theme === '16bit' || prefs.theme === 'dmg')) {
        document.documentElement.setAttribute('data-theme', prefs.theme);
      }
    }
  } catch(e) {}
})();
`.trim();
