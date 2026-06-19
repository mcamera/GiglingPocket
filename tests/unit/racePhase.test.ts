import { describe, expect, it } from "vitest";
import { phaseToStatus, statusLabel } from "../../src/lib/racing/phase";

describe("phaseToStatus", () => {
  it("maps 0 → idle", () => expect(phaseToStatus(0)).toBe("idle"));
  it("maps 1 → open", () => expect(phaseToStatus(1)).toBe("open"));
  it("maps 2 → in-progress", () => expect(phaseToStatus(2)).toBe("in-progress"));
  it("maps 3 → resolved", () => expect(phaseToStatus(3)).toBe("resolved"));
  it("maps 4 → cancelled", () => expect(phaseToStatus(4)).toBe("cancelled"));
  it("maps out-of-range positive → idle", () => expect(phaseToStatus(99)).toBe("idle"));
  it("maps negative → idle", () => expect(phaseToStatus(-1)).toBe("idle"));
});

describe("statusLabel", () => {
  it("returns 'Open' for open", () => expect(statusLabel("open")).toBe("Open"));
  it("returns 'In Progress' for in-progress", () => expect(statusLabel("in-progress")).toBe("In Progress"));
  it("returns 'Resolved' for resolved", () => expect(statusLabel("resolved")).toBe("Resolved"));
  it("returns 'Cancelled' for cancelled", () => expect(statusLabel("cancelled")).toBe("Cancelled"));
  it("returns empty string for idle (not shown in lobby)", () => expect(statusLabel("idle")).toBe(""));
});
