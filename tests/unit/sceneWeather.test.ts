import { describe, expect, it } from "vitest";
import { weatherForTemp } from "../../src/lib/racing/scene/weather";

describe("weatherForTemp", () => {
  it("cold → snow", () => expect(weatherForTemp("cold")).toBe("snow"));
  it("hot → heat", () => expect(weatherForTemp("hot")).toBe("heat"));
  it("average → clear", () => expect(weatherForTemp("average")).toBe("clear"));
  it("null → clear", () => expect(weatherForTemp(null)).toBe("clear"));
  it("undefined → clear", () => expect(weatherForTemp(undefined)).toBe("clear"));
  it("COLD (uppercase) → snow", () => expect(weatherForTemp("COLD")).toBe("snow"));
  it("HOT (uppercase) → heat", () => expect(weatherForTemp("HOT")).toBe("heat"));
  it("unknown string → clear", () => expect(weatherForTemp("weird")).toBe("clear"));
  it("empty string → clear", () => expect(weatherForTemp("")).toBe("clear"));
});
