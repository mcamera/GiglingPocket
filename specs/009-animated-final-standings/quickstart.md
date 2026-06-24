# Quickstart: Animated final standings reveal

## What changes

The FINAL STANDINGS view becomes an animated, tiered reveal:
- Finishers slide up one at a time, 1st → last.
- Top 3 reveal slowly (so you can see the podium), then it speeds up.
- 1st/2nd/3rd get gold/silver/bronze borders + emphasis; winner shows total time, 2nd/3rd show gap-to-winner; 4th+ show only position, name, gap.
- Reduced-motion users see the full list instantly.
- Music is unchanged.

## Implementation order

1. **Medal assets** — process `public/scene/{gold,silver,bronze}.png` in place (chroma-key `#FF00FF` → transparent + downscale to KB; overwrite, don't keep originals). Per file, e.g.:
   ```sh
   magick public/scene/gold.png -fuzz 12% -transparent '#FF00FF' -trim +repage -resize 96x96 -strip public/scene/gold.png
   ```
   Verify each is now transparent and in the KB range (`identify`/`ls -la`).
2. **Asset registry** — add `medal-gold`/`medal-silver`/`medal-bronze` keys in `src/lib/racing/scene/assets.ts`.
3. **Types** — extend `Standing` in `src/lib/racing/types.ts` with optional `finishSeconds?` and `gapToWinnerSeconds?`.
4. **Timing module** — add `src/lib/racing/standingsTiming.ts` (`finishSecondsFor`, `gapToWinnerSeconds`, `formatTotalTime`, `formatGap`).
5. **Tests** — add `tests/unit/standingsTiming.test.ts` (see contracts for cases). Run `npm test`.
6. **Populate timing** — in `useLiveRace.ts` standings-build block, set `finishSeconds`/`gapToWinnerSeconds` from `pet.finishedAtTick` and `secondsPerTick`.
7. **CSS** — add the `gp-standing-rise` keyframe + reduced-motion guard in `src/app/globals.css`.
8. **Component** — add `src/components/console/race/FinalStandings.tsx` (sequenced reveal, podium accents + medal image, tiered info, reduced-motion).
9. **Wire-up** — replace the inline standings block in `LiveRaceScreen.tsx` (~lines 301–336) with `<FinalStandings standings={race.result.standings} resolvePlayerName={playerNameFor} cancelled={status === "cancelled"} />`.

## Manual verification

1. `npm run dev`, open the console, watch/replay a race to completion.
2. Confirm entries appear sequentially from 1st, sliding up; top 3 perceptibly slower than 4th+.
3. Confirm gold/silver/bronze borders on the top 3, a transparent (no magenta) medal image to the left of positions 1–3, and that podium rows look more prominent.
4. Confirm winner shows an emphasized total time; 2nd/3rd show `+Xs` gap; 4th+ show only position + name + `+Xs`.
5. Toggle OS "reduce motion" → reopen standings → full list appears immediately, no slide/sequencing.
6. Confirm final-standings music still plays as before (unchanged).
7. Navigate back (B) mid-reveal → exits cleanly, no console errors.

## Done checklist

- [ ] `npm test` passes (incl. new `standingsTiming` tests)
- [ ] `npm run lint` clean
- [ ] `LiveRaceScreen.tsx` and `FinalStandings.tsx` under ~500 lines, no `any`
- [ ] Music behavior untouched
- [ ] Medal PNGs transparent + KB-sized (originals overwritten)
- [ ] Edge cases verified: 1–2 finishers, missing timing, cancelled race
