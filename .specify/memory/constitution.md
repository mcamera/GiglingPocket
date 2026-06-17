<!--
SYNC IMPACT REPORT
Version change: (template / unversioned) → 1.0.0
Bump rationale: Initial ratification of a concrete constitution from the template
  (all placeholders replaced). MAJOR baseline established.
Modified principles:
  - [PRINCIPLE_1_NAME] → I. Spec-Driven Development First
  - [PRINCIPLE_2_NAME] → II. Read/Write Separation (Spectator Without a Wallet)
  - [PRINCIPLE_3_NAME] → III. Experience-First, Minimally Functional
  - [PRINCIPLE_4_NAME] → IV. Real Gigaverse Data Only
  - [PRINCIPLE_5_NAME] → V. Faithful 16-bit Art Direction
  - (added)          → VI. Always Ship-Ready
Added sections:
  - Technology & Platform Constraints (tech stack + language policy)
  - Development Standards (right-sized for a 10-day solo sprint)
Removed sections: none
Templates requiring updates:
  - ✅ .specify/templates/plan-template.md (Constitution Check gate is generic; compatible)
  - ✅ .specify/templates/spec-template.md (independently-testable slices align w/ Principle II)
  - ✅ .specify/templates/tasks-template.md (optional-tests model aligns w/ Development Standards)
  - ⚠ No agent guidance file present yet (e.g., CLAUDE.md) — none required at this time
Follow-up TODOs: none
-->

# GiglingPocket Constitution

GiglingPocket is a fictional 16-bit color handheld that turns Gigaverse's onchain
Gigling Racing into a portable console. It is a solo, AI-assisted (vibe coding)
submission for GIGATHON 1, built within a ~10-day window (started 2026-06-15,
target submission ~2026-06-25). This constitution encodes the non-negotiable rules
that keep the project shippable, demo-ready, and aligned with the hackathon judging
criteria under a tight, single-builder timeline.

## Core Principles

### I. Spec-Driven Development First

Every feature MUST begin as a spec under `.specify/` before any implementation code
is written. The phased plan in `ROADMAP.md` is the single source of truth for scope
and ordering: P1 console shell → P2 spectator → P3 player → P4 hatchery (stretch).
Phases ship in order; a later phase MUST NOT block or destabilize an earlier one.
Scope changes are made by amending the spec/roadmap, not by improvising in code.

Rationale: With only ~10 days and one builder, written intent prevents rework and
keeps each commit pointed at the next demonstrable increment.

### II. Read/Write Separation (Spectator Without a Wallet)

Public read paths (no auth, no gas) MUST be strictly isolated from write paths
(Abstract wallet + JWT). Spectator mode MUST be fully usable with no wallet, no
login, and no transaction. Reads flow through the Gigaverse REST client and
Pusher-compatible realtime; writes flow only through the wallet/contract boundary.
Each mode is an independently shippable vertical slice — the Spectator slice alone
MUST stand as a complete, submittable product.

Rationale: Isolation de-risks the timeline (the safe, auth-free slice always works
in the demo) and keeps the riskiest work — auth, gas, signing — quarantined to the
final phases.

### III. Experience-First, Minimally Functional

The retro handheld experience — 16-bit color, console chrome, SFX on every
interaction — takes priority, but the product MUST be genuinely functional on real
data, not a mockup. When time forces a trade-off, prefer something more polished and
presentable with fewer features over feature-bloat that is half-working. A feature is
"done" only when it is both functional and feels like the console.

Rationale: Judging weights Execution (30%) and Creativity (25%); a smaller, polished,
real experience beats a large, rough one.

### IV. Real Gigaverse Data Only

All race, pet, leaderboard, and realtime data in the shipped app and the demo MUST
come from real Gigaverse / Gigling Racing APIs, contracts, and Pusher channels. Mocked
or fabricated race data MUST NOT appear in the demo. Mocks/fakes are permitted ONLY in
tests (named fake classes per Development Standards). Gigling Racing integration is the
spine of the product, not a backdrop.

Rationale: Judging gives explicit preference to strong Gigling Racing alignment
(Gigaverse Alignment 20%); authenticity is the differentiator.

### V. Faithful 16-bit Art Direction

The visual identity is a fictional 16-bit color handheld (SNES / Mega Drive vibe):
rich palette, sprite shading, parallax. It MUST NOT default to monochrome Gameboy,
which risks alienating younger players. A monochrome DMG theme MAY exist only as an
optional, unlockable toggle — never the default. Pixel font, console chassis, D-pad,
A/B buttons, boot screen, and per-interaction SFX are part of the identity, not
decoration.

Rationale: The novelty and the Novel & Experimental category's aesthetic award hinge
on a distinctive, broadly appealing look.

### VI. Always Ship-Ready

The `main` branch MUST stay deployable to Vercel as an installable PWA at all times.
No commit may leave the app unbuildable or undeployable. At any point in the sprint,
the current state MUST be demonstrable end-to-end on real data. Risky, write-path, or
stretch work happens behind clear boundaries so a broken experiment never blocks a
working demo.

Rationale: The deliverable is a hosted demo link plus a 30–90s video; "deployable now"
is the only state that can be submitted.

## Technology & Platform Constraints

- **Stack**: Next.js + React + Tailwind CSS. Onchain access via **viem** targeting
  Abstract (mainnet chainId 2741, testnet chainId 11124). Realtime via a
  Pusher-compatible client (GigaSocket).
- **Reads**: Gigaverse REST base `https://gigaverse.io/api/racing` (public endpoints)
  and public Pusher channels (`race-{raceId}`, `racing.lobby`, `global.chat.racing`).
- **Writes**: `PetRacingSystem` at `0x16e0B3D6394CE7597D34b73f5E5Fb165fD74394E`
  (`createRace`, `joinRace`, `claimReward`) gated behind Abstract wallet + JWT.
- **Delivery**: Installable PWA, hosted on Vercel.
- **Language**: All code, comments, docs, specs, and commit messages MUST be in
  English. Conversation with the builder happens in Portuguese; repository artifacts
  do not.

## Development Standards

Right-sized for a 10-day solo sprint. Quality rules that are cheap and high-value are
mandatory; ceremony that would slow velocity is deliberately scoped down.

- **Code style**: Functions ideally 4–20 lines; files under 500 lines; one
  responsibility per module (SRP). Names MUST be specific and unique — avoid `data`,
  `handler`, `Manager`. Types MUST be explicit; `any` is prohibited. No duplication —
  extract shared logic. Prefer early returns; cap nesting at ~2 indentation levels.
  Exception messages MUST include the offending value and the expected shape. Size
  limits are targets, not hard blockers.
- **Comments**: Write WHY, not WHAT. Keep existing comments on refactor — they carry
  intent and provenance. Public/shared functions get a docstring (intent + one usage
  example). Reference an issue number or commit SHA when a line exists due to a
  specific bug or upstream constraint.
- **Tests**: Runnable with a single command. Cover critical NON-UI logic only —
  race-state parsing, payout math, REST/contract clients. UI components are NOT
  required to have tests. Bug fixes get a regression test. External I/O (REST, Pusher,
  chain) is mocked with named fake classes, not inline stubs. Tests are F.I.R.S.T:
  fast, independent, repeatable, self-validating, timely.
- **Dependencies**: Only external boundaries — the Gigaverse REST client, viem/Abstract
  access, and Pusher — are wrapped behind a thin, project-owned interface and injected.
  Inside the app, follow React idioms (hooks/context) rather than constructor DI.
- **Structure**: Follow Next.js conventions. Prefer small, focused modules over god
  files. Keep paths predictable.
- **Formatting**: Use the default formatter/linter (Prettier/ESLint). No style debates
  beyond that.
- **Logging**: Structured JSON for debugging/observability; plain text only for
  user-facing output.

## Governance

This constitution supersedes ad-hoc practice for the duration of the hackathon. When a
rule and expedience conflict, the rule wins unless the constitution is amended.

- **Amendments**: Made by editing this file with a clear rationale. Each amendment
  updates the version and the Last Amended date and notes any downstream template or
  doc impact in the Sync Impact Report.
- **Versioning**: Semantic versioning. MAJOR = backward-incompatible principle removals
  or redefinitions; MINOR = a new principle/section or materially expanded guidance;
  PATCH = clarifications and non-semantic refinements.
- **Compliance**: Every spec and plan MUST pass a Constitution Check before
  implementation. Any deviation MUST be justified in the plan's Complexity Tracking
  with a simpler alternative considered and why it was rejected. Principle II
  (read/write separation), IV (real data), and VI (always ship-ready) are hard gates:
  a change that violates them is rejected, not justified.

**Version**: 1.0.0 | **Ratified**: 2026-06-16 | **Last Amended**: 2026-06-16
