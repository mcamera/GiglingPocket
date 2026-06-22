# Research: Spectator Mode (Feature 002)

**Date**: 2026-06-17 · **Branch**: `002-spectator-mode`
**Inputs**: spec.md, constitution v1.1.0, ROADMAP.md integration notes, P1's merged
`src/lib` boundary pattern. Lens: solo builder, ~10-day sprint, read-only slice,
experience-first but real data, few dependencies, demo must never go blank.

---

## D1. REST read boundary (race/pet/leaderboard data)

**Decision**: A thin project-owned `RacingApiClient` interface over the public base
`https://gigaverse.io/api/racing`, implemented with the native `fetch` API. Path
construction is centralized in `endpoints.ts`. The client returns **raw payloads**;
domain normalization happens in pure mappers (D5), not in the client.

**Rationale**: Mirrors P1's "wrap external boundaries behind a thin, injected
interface" rule (constitution Development Standards) and the existing
`SoundEngine`/`PreferenceStore` shape, so the team pattern is consistent and the client
is trivially swapped for `FakeRacingApiClient` in tests. Native `fetch` keeps the
dependency footprint at zero for HTTP. All endpoints used are the documented public
ones (no auth header), which is what makes Spectator wallet-free (FR-017, Principle II).

**Endpoints consumed** (all public, no auth):
`GET /races` (lobby), `GET /race/{id}` + `GET /race-state?raceId=` (live/detail),
`GET /races/{address}` and/or `GET /pets/stats?ids=` (roster), `GET /pets/{id}/stats`
(detail), `GET /leaderboard/elo` (board).

**Alternatives considered**:
- SWR / TanStack Query: nice caching/revalidation, but adds a runtime dep and config
  for a handful of screens where a small custom hook + the socket already cover live
  refresh. Rejected (cost > benefit for this slice; revisit if P3 grows the surface).
- Fetching in Server Components: the live view and roster lookups are inherently
  client-interactive (address input, socket subscription), so a uniform client-fetch
  model is simpler than splitting server/client data paths. Rejected for this phase.

---

## D2. Realtime boundary (live race + item events)

**Decision**: A thin `RaceSocket` interface over GigaSocket using the **`pusher-js`**
client (GigaSocket is Pusher-compatible). Subscribe anonymously to public channels:
`race-{raceId}` (events `tick-advanced`, `race-broadcast`, `item-submitted`,
`chat-message`) for the live viewer, and `racing.lobby` (`race-updated`,
`lobby-snapshot`) for the lobby. No private-channel auth is used.

**Rationale**: GigaSocket speaks the Pusher protocol, so the battle-tested `pusher-js`
client gives reconnection, channel multiplexing, and connection-state events for free —
exactly the reconnect/last-known-state behavior the spec's edge cases demand, at far
less risk than a hand-rolled WebSocket in a 10-day budget. Public channels subscribe
without a token, preserving the no-wallet guarantee (Principle II). Wrapping it behind
`RaceSocket` keeps the live-view logic testable with `FakeRaceSocket` (emit synthetic
`item-submitted` events in unit tests for the mapper, and drive the UI manually).

**Alternatives considered**:
- Raw `WebSocket` against the Pusher endpoint: full control but we'd re-implement
  ping/pong, reconnect backoff, and the Pusher framing. Rejected (re-inventing the one
  thing the official client already hardens).
- Polling only (no socket): simplest, but item events (boost/sabotage) are the
  dramatic centerpiece (US 2, SC-003) and polling would miss/delay them. Rejected as
  the primary path; retained only as the **fallback** (see D6).

---

## D3. Client-side data fetching & caching strategy

**Decision**: Per-screen React hooks (`useRaceList`, `useLiveRace`, `useRoster`,
`useLeaderboard`) own fetch lifecycle, loading/error/empty states, and an in-memory,
session-only cache. No global store; no persistence.

**Rationale**: Each screen has a distinct refresh model (lobby = socket snapshot +
periodic refetch; live = socket stream + poll fallback; roster = one-shot on address
submit; leaderboard = one-shot). Localizing this in hooks matches P1's
`useSound`/`useTheme`/`useConsoleInput` pattern and keeps the boundary clients pure
data-access. Session-only memory cache honors the spec Assumption "no cross-session
persistence" and avoids stale onchain data after a reload.

**Alternatives considered**:
- A shared context/store for all racing data: premature for four loosely-coupled
  screens; would centralize unrelated lifecycles. Rejected.

---

## D4. Roster virtualization (100+ giglings, no jank)

**Decision**: Windowed rendering with **`@tanstack/react-virtual`** for the roster list
(US 3, FR-012, SC-004); the lobby and leaderboard render normally unless they prove
large, in which case the same hook is reused.

**Rationale**: FR-012/SC-004 explicitly require a 100+ roster to scroll smoothly with
no blank rows. `@tanstack/react-virtual` is a headless, ~tiny, framework-idiomatic
windowing primitive (no opinions on markup, so the pixel-art row styling is unaffected)
and is the lowest-risk way to hit the perf bar. P1's research (D3) already flagged that
a 2D/large-list need in P2 would be revisited here — this is that revisit.

**Alternatives considered**:
- Hand-rolled windowing: doable but a known time sink (measuring, overscan, resize
  handling) for no differentiation. Rejected.
- `react-window`: comparable, but `@tanstack/react-virtual` is headless and aligns with
  the dynamic-measure needs of variable pixel rows. Chosen for flexibility.
- Plain render + pagination: pagination fights the "browse a roster" feel and still
  janks on big pages. Rejected.

---

## D5. Payload normalization (raw API → domain read-models)

**Decision**: Pure, side-effect-free mappers in `lib/racing/mappers.ts` convert raw
REST/socket payloads into the domain read-models in data-model.md (`Race`, `Gigling`,
`ItemEvent`, `LeaderboardRow`). Race phase codes `0..4` map to a `RaceStatus` union in
`phase.ts`; ELO ordering lives in `leaderboard.ts`; address checks in `address.ts`.

**Rationale**: The constitution names "race-state parsing, payout math, REST/contract
clients" as the critical NON-UI logic that MUST be unit-tested. Concentrating all
shape-translation in pure functions makes that coverage cheap and F.I.R.S.T., isolates
the UI from upstream field churn (the API is partly undocumented — ROADMAP notes), and
gives one place to fix a mapping bug with a regression test.

**Phase mapping** (from ROADMAP): `0 IDLE → "idle"`, `1 OPEN → "open"`,
`2 RESOLVING → "in-progress"`, `3 RESOLVED → "resolved"`, `4 CANCELLED → "cancelled"`.
The user-facing three-state label (Open / In Progress / Resolved) is derived from this.

**Alternatives considered**:
- Normalizing inside the client or inside components: would entangle I/O or UI with
  parsing and make the critical logic hard to unit-test. Rejected per Dev Standards.

---

## D6. Live-view resilience (socket-first, poll fallback, last-known-state)

**Decision**: `useLiveRace` subscribes via `RaceSocket` first. On socket
connect-failure or drop, it (a) keeps the last rendered race state on screen, (b) shows
a subtle "reconnecting" indicator, and (c) starts polling `GET /race-state?raceId=` on
a short interval until the socket recovers. Phase transitions (Open→In-Progress→
Resolved) update the view in place; a resolved race renders the static standings.

**Rationale**: Principle VI (always ship-ready) and the spec edge cases require the demo
never to blank out if realtime hiccups. Socket-first preserves the < 3s item-event
drama (SC-003); the REST poll is the safety net that still satisfies the "updates
without manual refresh" requirement (FR-005) under degraded connectivity.

**Alternatives considered**:
- Socket-only: cleanest code but a single point of failure during a live demo.
  Rejected (unacceptable risk for the centerpiece screen).
- Poll-only: resilient but misses the instant item-event punch. Rejected as primary.

---

## D7. Navigation & SFX integration with the P1 shell

**Decision**: Reuse the existing intent stream end-to-end. Extend the `ScreenId` union
with `spectator-menu | race-list | live-race | roster | gigling-detail | leaderboard`;
flip the home menu's "Spectator" entry from `coming-soon` to `available` pointing at
`spectator-menu`. Extend `SfxId` with `race-start | item-used | race-end` and add the
matching assets under `public/sfx/`. The roster address field and the live screen
consume the same `useConsoleInput` intents (D-pad to move focus, A to select, B to
back); text entry for the address uses an on-screen/keyboard field that does not break
the intent model.

**Rationale**: FR-018/Principle V require visual + interaction continuity with the
console. The `navReducer` is already generic over `destinations`/`focusCount`, so new
screens need no reducer changes beyond the wider `ScreenId` type — keeping the pure
reducer's existing tests valid. Extending `SfxId` (vs. a new audio engine) honors the
spec Assumption that P1's `SoundEngine` is reused.

**Alternatives considered**:
- A separate router/navigation for spectator screens: would fork the console input
  model and risk visual drift. Rejected.

---

## D8. Test setup (single command, non-UI logic, named fakes)

**Decision**: Continue with **Vitest** (`npm test`). New unit suites cover only the
pure racing logic: `mappers` (raw→domain), `phase` (code→status), `itemEvent`
(`item-submitted`→`ItemEvent`), `leaderboard` (ELO descending), and `address`
(valid/invalid/checksum/empty). `FakeRacingApiClient` and `FakeRaceSocket` are named
fakes used where a test needs to drive a hook's data path; UI screens remain untested
per Development Standards.

**Rationale**: Matches P1's D8 and the constitution's "critical NON-UI logic only" with
named fakes for external I/O. These mappers are exactly the race-state-parsing the
constitution calls out as must-test, and they are the most likely to break against a
partly-undocumented API — so they earn the coverage.

**Alternatives considered**:
- Playwright E2E for the live race: high value but time-expensive and flaky against
  live onchain data in a 10-day sprint; the quickstart manual demo checklist covers the
  end-to-end path instead. Deferred (same call as P1).

---

## Resolved unknowns

All Technical Context items are resolved; no `NEEDS CLARIFICATION` remain. Net new
runtime dependency footprint: **`pusher-js`** (realtime) + **`@tanstack/react-virtual`**
(roster windowing). REST access, normalization, ordering, and address validation are
dependency-free behind thin project-owned interfaces, reusing the P1 lib/hooks seam.
