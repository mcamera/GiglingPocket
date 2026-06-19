# Quickstart: Spectator Mode (Feature 002)

**Branch**: `002-spectator-mode` · **Prereq**: Feature 001 (console shell) merged on
`main`. This slice adds the four wallet-free spectator screens on top of the shell.

## Run

```bash
npm install            # picks up new deps: pusher-js, @tanstack/react-virtual
npm run dev            # http://localhost:3000
```

## Verify (single command)

```bash
npm test && npm run lint
```

Unit suites that MUST pass (non-UI logic only — Development Standards):

- `tests/unit/racePhase.test.ts` — phase code 0..4 → status; out-of-range → idle
- `tests/unit/racingMappers.test.ts` — raw → `Race`/`Gigling`, tolerant of missing fields
- `tests/unit/itemEvent.test.ts` — `item-submitted` → `ItemEvent`; boost vs sabotage
- `tests/unit/leaderboardOrder.test.ts` — ELO descending, stable tiebreak, 1-based rank
- `tests/unit/address.test.ts` — empty / malformed / valid address branches

## Demo path (manual end-to-end, real data, no wallet)

> The entire walkthrough MUST complete with no wallet extension and no login prompt
> (FR-017, SC-005). If any screen asks to connect a wallet, that is a failure.

1. **Boot → Home**: Power on the console; Home now shows **Spectator** as an active
   entry (no longer "coming soon"). Navigate with the D-pad / arrow keys; SFX on move.
2. **Spectator menu**: Press A on Spectator → submenu with **Races**, **Roster**,
   **Leaderboard**.
3. **User Story 1 — Race list**: Open **Races**. Confirm real races appear with status
   (Open / In Progress / Resolved) and participant count (FR-001/FR-002). If no races
   exist, confirm the friendly empty state (FR-003).
4. **User Story 2 — Live race**: Enter an **In Progress** race. Confirm giglings show
   position/phase and the view updates within ~3s with no manual refresh (FR-004/FR-005,
   SC-002). Wait for a boost/sabotage: confirm an on-screen toast (FR-006) **and** an
   SFX (`item-used`, FR-007) within ~3s (SC-003). Confirm race-start / race-end SFX
   (FR-008) and final standings on resolution (FR-009). Re-enter a **Resolved** race and
   confirm the static standings summary.
   - **Resilience check**: kill network briefly mid-race → last-known state stays on
     screen, a "reconnecting" hint shows, then it recovers via poll/socket (research D6).
5. **User Story 3 — Roster**: Open **Roster**, paste a known address with many giglings
   (e.g. the builder's). Confirm each gigling shows name, Start/Speed/Stamina/Finish,
   rarity, faction, traits (FR-010/FR-011). Scroll a 100+ roster → no freeze/blank rows,
   fluid within ~5s (FR-012, SC-004). Try an empty-but-valid address (empty state,
   FR-013) and a malformed address (error message, FR-014). Tap a gigling → detail view.
6. **User Story 4 — Leaderboard**: Open **Leaderboard**. Confirm ELO-descending order
   with name + rank + score (FR-015). Tap a row → same gigling detail view (FR-016).
7. **Identity check**: Across all four screens, the chassis, pixel font, focus cursor,
   and palette match Feature 001 — no visual break (FR-018, SC-006). Toggle DMG theme;
   spectator screens recolor too.

## Definition of done (this feature)

- [ ] All five unit suites green; `npm run lint` clean.
- [ ] Demo path 1–7 passes on real Gigaverse data with **zero** wallet interaction.
- [ ] Live view degrades gracefully (no blank screen) on a dropped connection.
- [ ] Roster of 100+ scrolls smoothly (no jank/blank rows).
- [ ] `main` stays deployable to Vercel as the installable PWA (Principle VI).
- [ ] PR `feat(002): spectator mode` opened to `main`, body references `tasks.md`
      (constitution Git workflow).
