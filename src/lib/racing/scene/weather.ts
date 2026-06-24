import type { Weather } from "./types";

export type { Weather };

export function weatherForTemp(raceTemp: string | null | undefined): Weather {
  if (!raceTemp) return "clear";
  const t = raceTemp.toLowerCase();
  if (t === "cold") return "snow";
  if (t === "hot") return "heat";
  return "clear";
}
