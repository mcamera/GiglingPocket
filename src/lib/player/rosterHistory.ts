// Persisted list of recently searched roster addresses (most-recent-first).
// Survives PWA restarts via localStorage; SSR-safe (no-ops on the server).

const STORAGE_KEY = "gp.roster.history";
const MAX_ENTRIES = 8;

export function readRosterHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((a): a is string => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a))
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

/** Add an address to the front (deduped, case-insensitive), persist, return the new list. */
export function pushRosterHistory(address: string): string[] {
  const addr = address.toLowerCase();
  const next = [addr, ...readRosterHistory().filter((a) => a.toLowerCase() !== addr)].slice(0, MAX_ENTRIES);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage unavailable (private mode, quota) — silently ignore
    }
  }
  return next;
}

/** Short display form: 0x1234…abcd */
export function shortAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}
