type AddressCheck =
  | { ok: true; normalized: string }
  | { ok: false; reason: "empty" | "format" };

/** Validates + normalizes a wallet address before any roster fetch (FR-014). */
export function checkAddress(input: string): AddressCheck {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, reason: "empty" };

  // Must start with 0x and be exactly 42 chars (0x + 40 hex digits)
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
    return { ok: false, reason: "format" };
  }

  return { ok: true, normalized: trimmed.toLowerCase() };
}
