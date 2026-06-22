# Data Model: Spectator Mode (Feature 002)

**Date**: 2026-06-17 · **Branch**: `002-spectator-mode`

These are **client-side read-models** — the normalized domain shapes the UI consumes,
produced by the pure mappers (research D5) from raw Gigaverse REST/socket payloads.
They are not a database schema; nothing here is persisted across sessions. Field names
are TypeScript-flavored intent; exact raw→domain mapping lives in `lib/racing/mappers.ts`
and is unit-tested.

> Source of truth for raw shapes is the live Gigaverse API; mappers are tolerant of
> missing/extra fields (the API is partly undocumented — ROADMAP) and coerce to safe
> defaults rather than throwing, surfacing problems as empty/error UI states.

---

## RaceStatus (enum)

Derived from the onchain race phase code by `lib/racing/phase.ts`.

| Phase code | Domain `RaceStatus` | User-facing label |
| --- | --- | --- |
| 0 IDLE | `"idle"` | (hidden from lobby) |
| 1 OPEN | `"open"` | Open |
| 2 RESOLVING | `"in-progress"` | In Progress |
| 3 RESOLVED | `"resolved"` | Resolved |
| 4 CANCELLED | `"cancelled"` | Cancelled |

State transitions a live view must handle in place (edge cases): `open → in-progress`,
`in-progress → resolved`, and (defensive) `* → cancelled`.

> ⚠️ The mapping of `2 RESOLVING → "in-progress"` is the **assumed** live-racing window and
> MUST be confirmed against real `tick-advanced`/`item-submitted` traffic (tasks T026). If
> the active race stream is carried by a different phase code, update `phaseToStatus` and
> the FR-008 "race start" trigger accordingly — the live viewer depends on this being
> correct.

---

## Race

A racing event shown in the lobby and watched in the live viewer.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | Race identifier (used for `race-{id}` channel + detail fetch). |
| `status` | `RaceStatus` | From phase mapping. |
| `participants` | `RaceParticipant[]` | The competing giglings + their live position. |
| `participantCount` | `number` | Convenience for the lobby card (FR-002). |
| `startedAt` | `number \| null` | Epoch ms when racing began, if known. |
| `resolvedAt` | `number \| null` | Epoch ms of resolution, if resolved. |
| `result` | `RaceResult \| null` | Final standings; non-null once `resolved`. |

**Validation / rules**
- A race with `status === "resolved"` MUST carry a `result` (else treated as
  in-progress until standings arrive).
- Lobby list excludes `idle`; shows `open`, `in-progress`, `resolved` (FR-002).

---

## RaceParticipant

One gigling's live standing within a race.

| Field | Type | Notes |
| --- | --- | --- |
| `gigling` | `GiglingSummary` | Identity + minimal stats for the track row. |
| `position` | `number` | Current rank/lane position during the race (US 2). |
| `phaseProgress` | `number` | 0..1 progression through the current phase. |
| `isLeading` | `boolean` | Derived: top `position`. |

---

## Gigling

A pet/character. Two read-model sizes share a core: `GiglingSummary` (lists/track) and
`Gigling` (full detail view).

### GiglingSummary (lists, track, leaderboard rows)

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | Pet id. |
| `name` | `string` | Display name (fallback to short id if absent). |
| `rarity` | `Rarity` | `"uncommon" \| "rare" \| "epic" \| "legendary" \| "giga"` (tier set per ROADMAP "Uncommon→Giga"). |
| `faction` | `string` | One of 8 factions. |

### Gigling (full detail — US 3 + US 4)

Extends the summary with the complete attribute set.

| Field | Type | Notes |
| --- | --- | --- |
| `...GiglingSummary` | — | All summary fields. |
| `stats` | `GiglingStats` | Start / Speed / Stamina / Finish (FR-011). |
| `gender` | `string` | From attributes. |
| `trackPreference` | `string \| null` | Preferred track condition. |
| `traits` | `Trait[]` | 1–3 traits, each 1–3★ (FR-011). |
| `elo` | `number \| null` | ELO score if available. |
| `ownerAddress` | `string \| null` | Owning wallet (roster context). |

### GiglingStats

| Field | Type | Notes |
| --- | --- | --- |
| `start` | `number` | "Start" stat. |
| `speed` | `number` | "Speed" stat. |
| `stamina` | `number` | "Stamina" stat. |
| `finish` | `number` | "Finish" stat. |

### Trait

| Field | Type | Notes |
| --- | --- | --- |
| `name` | `string` | Trait label. |
| `stars` | `1 \| 2 \| 3` | Rarity stars. |

---

## ItemEvent

A boost/sabotage action during a live race, mapped from a socket `item-submitted`
event. Drives the on-screen toast + SFX (US 2, FR-006/FR-007, SC-003).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | Stable key for de-duping toasts. |
| `kind` | `"boost" \| "sabotage"` | Determines toast style + which SFX nuance. |
| `itemName` | `string` | Human label of the item used. |
| `sourceGiglingId` | `string` | Who used it. |
| `targetGiglingId` | `string \| null` | Target (null for self-boost). |
| `at` | `number` | Epoch ms received; for ordering/expiry of the toast. |

**Rules**
- `kind === "sabotage"` implies a non-null `targetGiglingId`; if absent, treat as a
  generic item event (defensive, still notified).
- Toasts auto-expire after a short interval; identical `id` is shown once.

---

## RaceResult

| Field | Type | Notes |
| --- | --- | --- |
| `standings` | `Standing[]` | Ordered final placement. |

### Standing

| Field | Type | Notes |
| --- | --- | --- |
| `rank` | `number` | 1 = winner. |
| `gigling` | `GiglingSummary` | Who placed. |

---

## LeaderboardRow

A row in the ELO leaderboard (US 4). Tapping it opens the shared Gigling detail.

| Field | Type | Notes |
| --- | --- | --- |
| `rank` | `number` | 1-based position after ELO-descending sort. |
| `gigling` | `GiglingSummary` | Identity for the row. |
| `elo` | `number` | Score shown (FR-015). |
| `giglingId` | `string` | Navigation key to the detail view (FR-016). |

**Rules**
- Rows are ordered by `elo` descending (`leaderboard.ts`), then by stable tiebreak
  (id) for determinism in tests.

---

## Roster (query result)

Not a stored entity — the result of looking up an address (US 3).

| Field | Type | Notes |
| --- | --- | --- |
| `address` | `string` | Normalized, validated wallet address (`address.ts`). |
| `giglings` | `Gigling[]` | All owned giglings; may be large (100+, FR-012). |
| `state` | `"loading" \| "ready" \| "empty" \| "invalid" \| "error"` | Drives the screen's UI branch (FR-013/FR-014). |

**Rules**
- `invalid` is set synchronously by address validation before any fetch (FR-014).
- `empty` is a successful fetch with zero giglings (FR-013), distinct from `error`.

---

## Wallet Address (value, not stored)

Public lookup key for the roster viewer. Validated/normalized by `lib/racing/address.ts`
(non-empty, correct hex length/`0x` prefix, optional checksum normalization). **No
signature, JWT, or wallet connection is involved** — this is read-only identity input,
which is what keeps Spectator within Principle II (read/write separation).
