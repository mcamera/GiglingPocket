import { describe, expect, it } from "vitest";
import { estimatePayout, formatEth } from "../../src/lib/player/payout";

describe("estimatePayout", () => {
  it("returns 0 when fieldSize is 0", () => {
    expect(estimatePayout(500_000_000_000_000n, 0, [5500])).toBe(0n);
  });

  it("returns 0 when payoutBps is empty", () => {
    expect(estimatePayout(500_000_000_000_000n, 8, [])).toBe(0n);
  });

  it("returns 0 when rank has 0 bps", () => {
    expect(estimatePayout(500_000_000_000_000n, 8, [5500, 0], 1)).toBe(0n);
  });

  it("returns 0 when rank is out of bounds", () => {
    expect(estimatePayout(500_000_000_000_000n, 8, [5500], 5)).toBe(0n);
  });

  it("computes 1st place payout correctly (55% of pool)", () => {
    const fee = 500_000_000_000_000n; // 0.0005 ETH
    const fieldSize = 8;
    const payoutBps = [5500]; // 55%
    const pool = fee * BigInt(fieldSize); // 0.004 ETH
    const expected = (pool * 5500n) / 10000n; // 0.0022 ETH
    expect(estimatePayout(fee, fieldSize, payoutBps)).toBe(expected);
  });

  it("computes 2nd place payout at rank 1", () => {
    const fee = 1_000_000_000_000_000n; // 0.001 ETH
    const fieldSize = 4;
    const payoutBps = [5000, 3000]; // 50%, 30%
    const pool = fee * BigInt(fieldSize); // 0.004 ETH
    const expected = (pool * 3000n) / 10000n; // 0.0012 ETH
    expect(estimatePayout(fee, fieldSize, payoutBps, 1)).toBe(expected);
  });
});

describe("formatEth", () => {
  it("formats large amounts with 4 decimal places", () => {
    expect(formatEth(1_000_000_000_000_000n)).toBe("0.0010 ETH");
  });

  it("formats small amounts with 6 decimal places", () => {
    expect(formatEth(100_000_000_000_000n)).toBe("0.000100 ETH");
  });

  it("formats 0 wei", () => {
    expect(formatEth(0n)).toBe("0.000000 ETH");
  });
});
