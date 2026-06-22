# Implementation Plan: Spectator Mode

**Branch**: `002-spectator-mode` | **Date**: 2026-06-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-spectator-mode/spec.md`

## Summary

Build Spectator Mode (Phase P2): the wallet-free, read-only slice of GiglingPocket
that tunes the console into live Gigling Racing. Four screens reachable from the home
menu's now-active "Spectator" entry — a race lobby/browser, a realtime live-race
viewer with boost/sabotage notifications + SFX, an address roster viewer that stays
smooth at 100+ giglings, and an ELO leaderboard — all sharing one gigling stats detail
view. Every byte of data is real Gigaverse data; no wallet, login, or transaction
anywhere.

Technical approach (from research.md): two new thin, project-owned read boundaries plug
into the `src/lib` seam the console shell already established — a `RacingApiClient`
wrapping the public REST base `https://gigaverse.io/api/racing`, and a `RaceSocket`
wrapping the Pusher-compatible GigaSocket realtime (via `pusher-js`). Raw payloads are
normalized by pure, unit-tested mappers (race phase → status, raw pet → `Gigling`,
`item-submitted` → `ItemEvent`, ELO ordering). New client screens consume the data
through React hooks, reusing the existing `navReducer`/`useConsoleInput` intent stream
and extending `SfxId` for race events. The roster list is windowed with
`@tanstack/react-virtual`. The live view prefers the socket and falls back to REST
polling so the demo never goes blank.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20) — unchanged from P1.
**Primary Dependencies**: Existing Next.js (App Router) + React + Tailwind + Serwist.
**New**: `pusher-js` (GigaSocket realtime client), `@tanstack/react-virtual` (roster
windowing). Data reads use the native `fetch` API behind a thin client — no SWR/Query.
**Storage**: None new. No backend, no DB. Optional in-session cache lives in memory
only (spec Assumption: no cross-session persistence). `localStorage` stays P1-only.
**Testing**: Vitest, single command `npm test`. New unit targets: race/pet/event
mappers, phase→status mapping, ELO ordering, address validation. External I/O (REST,
Pusher) mocked with named fakes (`FakeRacingApiClient`, `FakeRaceSocket`).
**Target Platform**: Evergreen desktop + mobile browsers; same installable PWA.
**Project Type**: Web application (single Next.js app, frontend-only — reads only).
**Performance Goals**: Browse→live-race in < 30s (SC-001); live updates on screen
< 3s after platform event (SC-002, SC-003); roster of 100 scrollable < 5s, no jank
(SC-004).
**Constraints**: Zero wallet/login/tx across all four screens (FR-017, Principle II);
console identity preserved (FR-018, Principle V); realtime reconnect + last-known-state
on drop (edge cases); `main` always deployable (Principle VI).
**Scale/Scope**: 5 new screens (race list, live race, roster, gigling detail,
leaderboard) + 1 spectator submenu; ~tens of races in lobby, 100+ giglings per roster,
hundreds of leaderboard rows. Solo builder, ~10-day sprint (P2 of 4).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
| --- | --- | --- |
| I. Spec-Driven Development First | ✅ PASS | Plan derives from spec.md; this is P2 in the roadmap, after merged P1; no scope expansion (player/hatchery stay out). |
| II. Read/Write Separation | ✅ PASS (hard gate) | Spectator is 100% reads. `RacingApiClient` + `RaceSocket` are read-only boundaries; no wallet, JWT, signing, or contract write touched. FR-017 encodes this as a testable requirement. |
| III. Experience-First, Minimally Functional | ✅ PASS | Genuinely functional on real data (live races, real rosters), not a mockup; each user story is a standalone polished slice. |
| IV. Real Gigaverse Data Only | ✅ PASS (hard gate) | All race/pet/leaderboard/realtime data comes from real Gigaverse REST + public Pusher channels. Fakes appear only in Vitest (named fake clients). No fabricated race data in the app/demo. |
| V. Faithful 16-bit Art Direction | ✅ PASS | New screens reuse the P1 chassis, pixel font, focus cursor, palette tokens; SFX extended, not replaced. DMG remains opt-in. |
| VI. Always Ship-Ready | ✅ PASS (hard gate) | Each story ships independently; live view degrades to polling/last-known-state so a dropped socket never blanks the demo; `main` stays Vercel-deployable. |
| Tech & Platform Constraints | ✅ PASS | Reads via REST base `…/api/racing` + public channels (`race-{id}`, `racing.lobby`). No viem/wallet this phase. English-only artifacts. |
| Development Standards | ✅ PASS | Single-command Vitest on non-UI logic (mappers/ordering/validation); named fakes for REST + Pusher; explicit types, no `any`; new I/O wrapped + injected via hooks; Prettier/ESLint default. |

**Result**: PASS. No violations → Complexity Tracking left empty. Two new runtime
dependencies (`pusher-js`, `@tanstack/react-virtual`) are justified in research.md
(D2, D4) and confined behind the boundary/seam, not sprinkled through the app.

## Project Structure

### Documentation (this feature)

```text
specs/002-spectator-mode/
├── plan.md              # This file
├── research.md          # Phase 0: 8 decisions (REST client, realtime, fetching, virtualization, normalization, live-fallback, nav/SFX, tests)
├── data-model.md        # Phase 1: read-model domain entities (Race, Gigling, ItemEvent, LeaderboardRow, …)
├── quickstart.md        # Phase 1: run/test/demo checklist for the four spectator screens
├── contracts/
│   └── internal-interfaces.md   # RacingApiClient, RaceSocket, mappers, new ScreenIds/SfxIds
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── app/                          # unchanged shell entry (layout, page, sw, globals)
├── components/
│   └── console/
│       ├── screens/
│       │   ├── HomeScreen.tsx            # (edit) Spectator entry becomes "available"
│       │   ├── SpectatorMenuScreen.tsx   # NEW: submenu → races / roster / leaderboard
│       │   ├── RaceListScreen.tsx        # NEW: lobby/browser (User Story 1)
│       │   ├── LiveRaceScreen.tsx        # NEW: realtime viewer + item notifications (US 2)
│       │   ├── RosterScreen.tsx          # NEW: address input + virtualized roster (US 3)
│       │   ├── GiglingDetailScreen.tsx   # NEW: shared stats view (US 3 + US 4)
│       │   └── LeaderboardScreen.tsx     # NEW: ELO ranking (User Story 4)
│       └── race/                         # NEW: presentational race/gigling widgets
│           ├── RaceCard.tsx
│           ├── RaceTrack.tsx             # gigling positions during a live race
│           ├── ItemEventToast.tsx        # boost/sabotage notification overlay
│           ├── GiglingRow.tsx
│           └── StatBar.tsx               # Start/Speed/Stamina/Finish bars
├── lib/
│   ├── racing/                           # NEW read boundaries + pure logic (unit-tested)
│   │   ├── RacingApiClient.ts            # interface + HTTP impl over /api/racing
│   │   ├── FakeRacingApiClient.ts        # test double (named fake)
│   │   ├── RaceSocket.ts                 # interface + GigaSocket/pusher-js impl
│   │   ├── FakeRaceSocket.ts             # test double (named fake)
│   │   ├── endpoints.ts                  # base URL + path builders (single source)
│   │   ├── mappers.ts                    # raw payload → domain (pure)
│   │   ├── phase.ts                      # race phase code (0..4) → RaceStatus (pure)
│   │   ├── leaderboard.ts                # ELO ordering helpers (pure)
│   │   └── address.ts                    # wallet-address validation/normalization (pure)
│   ├── nav/
│   │   └── intents.ts                    # (edit) extend ScreenId union
│   └── sound/
│       └── SoundEngine.ts                # (edit) extend SfxId: race-start/item-used/race-end
├── hooks/
│   ├── useRaceList.ts                    # NEW: fetch + refresh lobby
│   ├── useLiveRace.ts                    # NEW: socket-first, REST-poll fallback, item events
│   ├── useRoster.ts                      # NEW: fetch roster by address
│   └── useLeaderboard.ts                 # NEW: fetch ELO board

tests/
└── unit/
    ├── racingMappers.test.ts             # raw → Race/Gigling normalization
    ├── racePhase.test.ts                 # phase code → status
    ├── itemEvent.test.ts                 # item-submitted → ItemEvent
    ├── leaderboardOrder.test.ts          # ELO descending order
    └── address.test.ts                   # valid/invalid/malformed addresses
```

**Structure Decision**: Extends the same single Next.js App Router app. The new
`src/lib/racing/**` boundary is precisely the seam P1's plan reserved for "the later
phases' Gigaverse REST/Pusher boundaries" — it is injected into React via `src/hooks/**`
and consumed by pure-UI screens under `src/components/console/**`, exactly mirroring the
shell's sound/prefs/nav pattern. Tests target only `src/lib/racing` logic (mappers,
phase, ordering, address), never UI. Because every entry point here is a read, the
read/write separation (Principle II) is structural: no wallet/contract module exists in
this feature's tree at all — that boundary arrives only in P3.

## Complexity Tracking

> No constitution violations — section intentionally empty.
