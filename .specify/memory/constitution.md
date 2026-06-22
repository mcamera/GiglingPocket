<!--
SYNC IMPACT REPORT
Version change: 1.2.0 → 1.3.0
Bump rationale: Materially expanded guidance (MINOR), intent preserved. (a) Principle V
  broadened from "16-bit SNES / Mega Drive" as the sole identity to a colorful retro
  handheld identity that explicitly permits a GameBoy **Color** skin as the default;
  the hard rule (never default to monochrome DMG; DMG stays an optional toggle) is
  unchanged. (b) Principle I phase ordering updated to reflect the actual roadmap:
  P1 console shell → P2 spectator → P3 player → P4 GBC reskin → P5 hatchery (stretch).
  No principle removed; the intent of "distinctive, broadly appealing, colorful, never
  monochrome-default" is preserved.
Modified principles: I. Spec-Driven Development First (phase ordering only);
  V. Faithful 16-bit Art Direction → renamed "Faithful Colorful Retro Art Direction"
  (default broadened to allow GBC color skin; monochrome-default prohibition intact).
Added sections: none
Removed sections: none
Templates requiring updates:
  - ✅ .specify/templates/plan-template.md — no change needed
  - ✅ .specify/templates/spec-template.md — no change needed
  - ✅ .specify/templates/tasks-template.md — no change needed
Follow-up TODOs: none

Prior change (1.1.1 → 1.2.0, MINOR): New normative guidance added. Added a "Test stability
  (regression locks)" rule to Development Standards → Tests: existing tests must not
  be weakened/skipped/deleted to pass unrelated changes; a test may change only when
  the behaviour under test is intentionally changed, and the project owner must be
  warned (which tests, why) before the change. No principle added, removed, or
  redefined.
Modified principles: none.
Added sections: Development Standards → Tests gains a "Test stability" bullet.
Removed sections: none
Templates requiring updates:
  - ✅ .specify/templates/plan-template.md — no change needed
  - ✅ .specify/templates/spec-template.md — no change needed
  - ✅ .specify/templates/tasks-template.md — no change needed
Follow-up TODOs: none

Prior change (1.1.0 → 1.1.1, PATCH): Wording clarification. Disambiguated JWT gating in the
  Technology & Platform Constraints section so the "+ JWT" qualifier no longer
  blanket-applies to direct on-chain contract writes. On-chain PetRacingSystem
  writes (createRace, joinRace, claimReward) are gated behind the Abstract wallet
  signature ALONE; JWT applies only to Gigaverse REST write endpoints (e.g.
  use-item). No principle added, removed, or redefined; intent of Principle II
  (read/write separation) is unchanged.
Modified principles: II. Read/Write Separation — clarifying parenthetical only
  (the "(Abstract wallet + JWT)" qualifier reworded to scope JWT to REST writes);
  principle name, intent, and rationale unchanged.
Added sections: none
Removed sections: none
Templates requiring updates:
  - ✅ .specify/templates/plan-template.md — no change needed (no hardcoded auth
    rule; Constitution Check is gate-driven)
  - ✅ .specify/templates/spec-template.md — no change needed
  - ✅ .specify/templates/tasks-template.md — no change needed
Follow-up TODOs: none

Prior change (1.0.0 → 1.1.0, MINOR): Added Git Workflow subsection to Development
  Standards (feature branches, PR-to-main before done, Vercel prod deploys from
  main).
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
and ordering: P1 console shell → P2 spectator → P3 player → P4 GBC reskin →
P5 hatchery (stretch). Phases ship in order; a later phase MUST NOT block or
destabilize an earlier one.
Scope changes are made by amending the spec/roadmap, not by improvising in code.

Rationale: With only ~10 days and one builder, written intent prevents rework and
keeps each commit pointed at the next demonstrable increment.

### II. Read/Write Separation (Spectator Without a Wallet)

Public read paths (no auth, no gas) MUST be strictly isolated from write paths
(on-chain writes via the Abstract wallet signature; a Gigaverse JWT is additionally
required only for REST write endpoints). Spectator mode MUST be fully usable with no wallet, no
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

### V. Faithful Colorful Retro Art Direction

The visual identity is a fictional colorful retro handheld: rich palette, sprite
shading, console chrome. The default skin MAY be any vibrant retro handheld look —
the original 16-bit SNES / Mega Drive vibe or a GameBoy **Color** skin (e.g. a yellow
GBC chassis with a cheerful Mario-palette screen) — chosen per the active roadmap
phase. It MUST NOT default to **monochrome** Gameboy, which risks alienating younger
players: a monochrome DMG theme MAY exist only as an optional, unlockable toggle —
never the default. Pixel font, console chassis, D-pad, A/B buttons, boot screen, and
per-interaction SFX are part of the identity, not decoration.

Rationale: The novelty and the Novel & Experimental category's aesthetic award hinge
on a distinctive, broadly appealing, colorful look — the specific era reference may
evolve, but "colorful and never monochrome-by-default" is the durable rule.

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
- **Writes (on-chain)**: `PetRacingSystem` at
  `0x16e0B3D6394CE7597D34b73f5E5Fb165fD74394E` (`createRace`, `joinRace`,
  `claimReward`) are signed transactions broadcast to Abstract (chainId 2741).
  They are gated behind the **Abstract wallet transaction signature alone** and do
  NOT require a Gigaverse JWT.
- **Writes (REST)**: Gigaverse REST write endpoints (e.g. `use-item`) are gated
  behind a **Gigaverse JWT** (in addition to the wallet). JWT-gated writes are out
  of scope until a later phase. The "+ JWT" requirement applies only to these REST
  writes, never to the direct on-chain contract calls above.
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
- **Test stability (regression locks)**: Existing tests encode agreed behaviour and
  MUST NOT be weakened, skipped, or deleted to make an unrelated change pass. A test
  may only be altered when the behaviour of the function under test is itself being
  intentionally changed — and in that case the maintainer (project owner) MUST be told
  which tests change and why BEFORE the change is made. Making a failing unrelated
  change pass by editing the test instead of the code is prohibited. Adding new tests
  is always allowed.
- **Dependencies**: Only external boundaries — the Gigaverse REST client, viem/Abstract
  access, and Pusher — are wrapped behind a thin, project-owned interface and injected.
  Inside the app, follow React idioms (hooks/context) rather than constructor DI.
- **Structure**: Follow Next.js conventions. Prefer small, focused modules over god
  files. Keep paths predictable.
- **Formatting**: Use the default formatter/linter (Prettier/ESLint). No style debates
  beyond that.
- **Logging**: Structured JSON for debugging/observability; plain text only for
  user-facing output.
- **Git workflow**:
  - Feature branches are named `NNN-short-slug` matching the spec ID (e.g.,
    `001-console-shell`, `002-spectator`).
  - No direct commits to `main`. All changes flow through pull requests.
  - A feature is **not considered done** until its PR is merged into `main`.
    Creating the PR is the final task of every feature, after tests pass and
    lint is clean.
  - The PR title follows `feat(NNN): short description`; the body references
    the spec's `tasks.md` so reviewers can trace completion.
  - Vercel production is connected to the `main` branch via GitHub integration.
    Never deploy to production using `vercel deploy` from a feature branch;
    deploy previews from feature branches are fine for testing.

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

**Version**: 1.3.0 | **Ratified**: 2026-06-16 | **Last Amended**: 2026-06-22
