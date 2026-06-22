# GiglingPocket

A fictional 16-bit color handheld that turns Gigaverse's onchain Gigling Racing into a
portable console. GIGATHON 1 entry.

## Development

```bash
npm run dev      # start the dev server
npm test         # run unit tests (vitest)
npm run lint     # eslint
npm run build    # production build
```

## Race recording & replay (dev only)

Live races can be recorded to `recordings/<session>/` and replayed at `/dev/replay`
without spending daily race limits. **Recording is OFF by default.**

To enable it:

1. Add to `.env.local` (dev only — recording never runs in production):

   ```bash
   NEXT_PUBLIC_RACE_RECORDING=1
   ```

2. Restart `npm run dev`, then watch a race (spectator or player). Each REST/socket
   event is written as a JSON file under `recordings/<race-id-timestamp>/`.
3. Open `/dev/replay`, pick a session, and replay the race client-side.

Leave `NEXT_PUBLIC_RACE_RECORDING` unset (or `0`) for normal use so live races don't
write files. The toggle lives in `src/hooks/useLiveRace.ts` (`RACE_RECORDING_ENABLED`).
