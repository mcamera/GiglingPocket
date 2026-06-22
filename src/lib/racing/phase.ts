export type RaceStatus = "idle" | "open" | "resolving" | "resolved" | "cancelled";

// Phase codes from PetRacingSystem contract (RaceTypes.sol):
// 0=IDLE, 1=OPEN (accepting joins), 2=RESOLVING (field full, awaiting offchain resolver),
// 3=RESOLVED (final ranking submitted, payouts claimable), 4=CANCELLED (refunds claimable)
export function phaseToStatus(phaseCode: number): RaceStatus {
  switch (phaseCode) {
    case 0: return "idle";
    case 1: return "open";
    case 2: return "resolving";
    case 3: return "resolved";
    case 4: return "cancelled";
    default: return "idle";
  }
}

export function statusLabel(status: RaceStatus): string {
  switch (status) {
    case "open":      return "Open";
    case "resolving": return "In Progress";
    case "resolved":  return "Resolved";
    case "cancelled": return "Cancelled";
    default: return "";
  }
}
