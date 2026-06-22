import { describe, expect, it } from "vitest";
import { checkAddress } from "../../src/lib/racing/address";

const VALID = "0xabcdef1234567890abcdef1234567890abcdef12";

describe("checkAddress — invalid inputs", () => {
  it("rejects empty string", () => {
    expect(checkAddress("")).toEqual({ ok: false, reason: "empty" });
  });
  it("rejects whitespace-only", () => {
    expect(checkAddress("   ")).toEqual({ ok: false, reason: "empty" });
  });
  it("rejects missing 0x prefix", () => {
    expect(checkAddress("abcdef1234567890abcdef1234567890abcdef12")).toEqual({
      ok: false, reason: "format",
    });
  });
  it("rejects too short (41 chars)", () => {
    expect(checkAddress("0xabcdef1234567890abcdef1234567890abcde")).toEqual({
      ok: false, reason: "format",
    });
  });
  it("rejects too long (43 chars)", () => {
    expect(checkAddress("0xabcdef1234567890abcdef1234567890abcdef123")).toEqual({
      ok: false, reason: "format",
    });
  });
  it("rejects non-hex characters", () => {
    expect(checkAddress("0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG")).toEqual({
      ok: false, reason: "format",
    });
  });
});

describe("checkAddress — valid inputs", () => {
  it("accepts a valid lowercase address", () => {
    const result = checkAddress(VALID);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.normalized).toBe(VALID);
  });

  it("accepts uppercase and normalizes to lowercase", () => {
    const upper = VALID.toUpperCase().replace("0X", "0x");
    const result = checkAddress(upper);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.normalized).toBe(VALID);
  });

  it("trims surrounding whitespace before validating", () => {
    const result = checkAddress(`  ${VALID}  `);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.normalized).toBe(VALID);
  });
});
