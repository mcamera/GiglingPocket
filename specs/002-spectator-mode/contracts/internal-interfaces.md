# Internal Interface Contracts: Spectator Mode (Feature 002)

This feature consumes **external read-only APIs** (Gigaverse REST + Pusher-compatible
GigaSocket) but exposes **no API of its own**. The contracts below are the thin,
project-owned boundaries that wrap that external I/O — the seam the constitution
requires and that P1 reserved for this phase — plus the pure logic functions that unit
tests target with named fakes.

> Signatures are TypeScript-flavored intent, not final code. Implementations live under
> `src/lib/racing/` (see plan.md). Domain types (`Race`, `Gigling`, `ItemEvent`, …) are
> defined in data-model.md.

---

## RacingApiClient (REST read boundary)

Wraps the public base `https://gigaverse.io/api/racing`. **No auth header is ever
set** — that is what keeps Spectator wallet-free (FR-017, Principle II). Returns raw
payloads; normalization is done by the mappers, not here.

```ts
interface RacingApiClient {
  /** Lobby: all current races (raw). GET /races */
  listRaces(signal?: AbortSignal): Promise<unknown>;
  /** One race detail (raw). GET /race/{id} */
  getRace(raceId: string, signal?: AbortSignal): Promise<unknown>;
  /** Live state snapshot (raw). GET /race-state?raceId= */
  getRaceState(raceId: string, signal?: AbortSignal): Promise<unknown>;
  /** Roster for an address (raw). GET /races/{address} or /pets/stats?ids= */
  getRosterByAddress(address: string, signal?: AbortSignal): Promise<unknown>;
  /** Single pet stats (raw). GET /pets/{id}/stats */
  getGiglingStats(giglingId: string, signal?: AbortSignal): Promise<unknown>;
  /** ELO leaderboard (raw). GET /leaderboard/elo */
  getEloLeaderboard(signal?: AbortSignal): Promise<unknown>;
}
```

**Contract rules**
- MUST set no `Authorization` header on any call (read/write separation gate).
- Network/HTTP errors reject; callers (hooks) translate rejection into an `error` UI
  state — the client itself does not render or swallow.
- `AbortSignal` is honored so screen unmounts/address re-queries cancel in-flight reads.
- A `FakeRacingApiClient` returns canned raw fixtures for tests and records calls.

---

## RaceSocket (realtime read boundary)

Wraps GigaSocket via `pusher-js`. Subscribes **only to public channels, anonymously** —
no `pusher/auth` private-channel call (Principle II).

```ts
type ConnectionState = "connecting" | "connected" | "reconnecting" | "disconnected";

interface RaceSocketSubscription {
  /** Stop listening and release the channel. Idempotent. */
  unsubscribe(): void;
}

interface RaceSocket {
  /** Current transport state, for the live view's reconnect indicator. */
  readonly state: ConnectionState;
  /** Observe connection-state changes (drives degraded-mode UI, edge cases). */
  onStateChange(listener: (state: ConnectionState) => void): () => void;

  /** Subscribe to one race's channel: race-{raceId}. */
  subscribeRace(
    raceId: string,
    handlers: {
      onTick?: (raw: unknown) => void;        // tick-advanced
      onBroadcast?: (raw: unknown) => void;   // race-broadcast (phase/result)
      onItem?: (raw: unknown) => void;        // item-submitted (boost/sabotage)
    },
  ): RaceSocketSubscription;

  /** Subscribe to the lobby channel: racing.lobby. */
  subscribeLobby(
    handlers: {
      onRaceUpdated?: (raw: unknown) => void; // race-updated
      onSnapshot?: (raw: unknown) => void;    // lobby-snapshot
    },
  ): RaceSocketSubscription;
}
```

**Contract rules**
- MUST NOT call the private-channel auth endpoint; only public channels are used.
- Handlers receive **raw** event payloads; mapping to `ItemEvent`/`Race` is the mappers'
  job, keeping translation pure and testable.
- Reconnection is delegated to `pusher-js`; `state`/`onStateChange` expose it so
  `useLiveRace` can show "reconnecting" and start the REST poll fallback (research D6).
- A `FakeRaceSocket` lets tests emit synthetic `item-submitted`/broadcast payloads and
  drive `state` transitions deterministically.

---

## Pure logic (unit-tested, no I/O)

### Phase mapping — `lib/racing/phase.ts`

```ts
type RaceStatus = "idle" | "open" | "in-progress" | "resolved" | "cancelled";
/** Maps onchain phase code (0..4) to domain status; unknown → "idle" (defensive). */
function phaseToStatus(phaseCode: number): RaceStatus;
/** User-facing label for a status; "idle" is not shown in the lobby. */
function statusLabel(status: RaceStatus): string;
```

Rules (tested): `0→idle, 1→open, 2→in-progress, 3→resolved, 4→cancelled`; out-of-range
→ `idle`. NOTE: the `2 → in-progress` row is the live-racing assumption (data-model I1);
keep the test data-driven so a corrected mapping is a one-line change + test update.

### Mappers — `lib/racing/mappers.ts`

```ts
function toRace(raw: unknown): Race;
function toGigling(raw: unknown): Gigling;
function toGiglingSummary(raw: unknown): GiglingSummary;
function toItemEvent(raw: unknown): ItemEvent | null; // null if not an item event
```

Rules (tested): tolerant of missing/extra fields; coerces absent name→short id, absent
stats→0, absent traits→`[]`; never throws on malformed input (returns a safe default or
`null` for `toItemEvent`). `toItemEvent` sets `kind: "sabotage"` only when a target is
present; otherwise `"boost"`.

### Leaderboard ordering — `lib/racing/leaderboard.ts`

```ts
/** Sort rows by ELO descending, stable tiebreak by giglingId, then assign 1-based rank. */
function rankByElo(rows: Omit<LeaderboardRow, "rank">[]): LeaderboardRow[];
```

Rules (tested): strictly descending ELO; deterministic tiebreak so test snapshots are
stable; ranks are contiguous from 1.

### Address validation — `lib/racing/address.ts`

```ts
type AddressCheck =
  | { ok: true; normalized: string }
  | { ok: false; reason: "empty" | "format" };
/** Validate + normalize a wallet address before any roster fetch (FR-014). */
function checkAddress(input: string): AddressCheck;
```

Rules (tested): empty/whitespace → `{ ok:false, reason:"empty" }`; wrong length or
missing/!`0x` hex → `{ ok:false, reason:"format" }`; valid → normalized (lowercased or
checksummed) address. Invalid input MUST short-circuit before the client is called.

### Endpoints — `lib/racing/endpoints.ts`

```ts
const RACING_BASE = "https://gigaverse.io/api/racing";
const paths = {
  races: () => `${RACING_BASE}/races`,
  race: (id: string) => `${RACING_BASE}/race/${id}`,
  raceState: (id: string) => `${RACING_BASE}/race-state?raceId=${encodeURIComponent(id)}`,
  rosterByAddress: (addr: string) => `${RACING_BASE}/races/${addr}`,
  giglingStats: (id: string) => `${RACING_BASE}/pets/${id}/stats`,
  eloLeaderboard: () => `${RACING_BASE}/leaderboard/elo`,
};
```

Single source for URL construction so a base/path change is one edit (and ids are URL-
encoded once, here).

---

## Shell integration deltas (edits to P1 contracts)

These extend, not replace, the Feature 001 interfaces.

### `lib/nav/intents.ts` — widen `ScreenId`

```ts
type ScreenId =
  | "boot" | "home" | "settings" | "coming-soon"        // P1 (unchanged)
  | "spectator-menu" | "race-list" | "live-race"        // P2 (new)
  | "roster" | "gigling-detail" | "leaderboard";        // P2 (new)
```

The pure `navReducer` is generic over `destinations`/`focusCount`, so widening the union
requires **no reducer logic change** — existing reducer tests stay valid.

### `lib/sound/SoundEngine.ts` — extend `SfxId`

```ts
type SfxId =
  | "boot" | "navigate" | "confirm" | "back" | "error"  // P1 (unchanged)
  | "race-start" | "item-used" | "race-end";            // P2 (new)
```

New assets land in `public/sfx/`; `VALID_SFX_IDS` and the loader extend accordingly. No
audio-engine rewrite (research D7). Played on race start (FR-008), boost/sabotage
(FR-007), and race end (FR-008).

### `lib/config/menu.ts` — activate Spectator

The `spectator` entry flips `state: "coming-soon" → "available"` and
`destination: "coming-soon" → "spectator-menu"`. The `player` entry stays
`coming-soon` (P3). This is the single switch that turns the feature on in the home menu.
