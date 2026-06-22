/**
 * Estimates the payout for a given finish rank based on race parameters from
 * the REST API. This is an approximation — the actual payout may differ due
 * to jackpot randomness or rounding. Clearly marked as estimate in the UI.
 *
 * payoutBps[0] = 1st place share in basis points (e.g. 5500 = 55%).
 * The gross pool = entryFeeWei × fieldSize. Fees reduce the net payout but
 * we return the gross share as a conservative upper estimate.
 */
export function estimatePayout(
  entryFeeWei: bigint,
  fieldSize: number,
  payoutBps: readonly number[],
  rank = 0,
): bigint {
  if (fieldSize <= 0 || payoutBps.length === 0) return 0n;
  const bps = BigInt(payoutBps[rank] ?? 0);
  if (bps === 0n) return 0n;
  const grossPool = entryFeeWei * BigInt(fieldSize);
  return (grossPool * bps) / 10000n;
}

/** Formats a wei bigint as a human-readable ETH string (e.g. "0.0055 ETH"). */
export function formatEth(wei: bigint): string {
  const eth = Number(wei) / 1e18;
  return `${eth.toFixed(eth < 0.001 ? 6 : 4)} ETH`;
}
