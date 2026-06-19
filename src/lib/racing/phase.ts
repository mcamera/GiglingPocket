export type RaceStatus = "idle" | "open" | "in-progress" | "resolved" | "cancelled";

// NOTE (data-model I1): phase 2 → "in-progress" is assumed to be the live-racing window.
// Verify against real tick-advanced/item-submitted traffic in T026; update here if wrong.
export function phaseToStatus(phaseCode: number): RaceStatus {
  switch (phaseCode) {
    case 0: return "idle";
    case 1: return "open";
    case 2: return "in-progress";
    case 3: return "resolved";
    case 4: return "cancelled";
    default: return "idle";
  }
}

export function statusLabel(status: RaceStatus): string {
  switch (status) {
    case "open": return "Open";
    case "in-progress": return "In Progress";
    case "resolved": return "Resolved";
    case "cancelled": return "Cancelled";
    default: return "";
  }
}
