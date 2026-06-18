# Quickstart: Console Shell (Feature 001)

## Prerequisites

- Node.js LTS (≥ 20) and npm.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

## Single-command tests (non-UI logic)

```bash
npm test         # Vitest: navReducer, SoundSetting/gain, PreferenceStore
```

## Production build / PWA check

```bash
npm run build && npm run start   # serve the built app, then verify install + offline
```

## Manual demo checklist (the end-to-end slice)

Walk this exact path — it mirrors the spec's success criteria:

1. **Boot** — open the app; the splash + boot sound play, then the home screen
   appears within a few seconds (SC-001). With OS "reduce motion" on, the splash is
   static but still resolves to home (FR-014).
2. **Navigate (keyboard)** — use arrow keys to move focus; each move plays the
   navigate SFX and the focused entry is clearly highlighted (FR-004/005).
3. **Navigate (on-screen)** — repeat using the on-screen D-pad/A/B; behavior is
   identical (SC-002 parity).
4. **Coming soon** — select "Spectator" → a coming-soon screen with a short blurb
   appears; press B → back to home with the same entry focused (US2).
5. **Theme** — open Settings, enable DMG: the whole console recolors instantly, no
   reload (SC-004). Toggle back to 16-bit.
6. **Sound** — mute, then navigate: silent. Unmute + set volume: SFX return at level.
7. **Persist** — reload the page: theme + sound choices are remembered (SC-005).
8. **Install** — on a supported mobile browser, "Add to Home Screen"; launch standalone
   (SC-006).
9. **Offline** — with the app loaded once, disable the network and reload: boot +
   full shell navigation still work (SC-007).
10. **Responsive** — resize from 320px to 1920px: no clipped controls, text legible
    (SC-008).
11. **No errors** — the browser console shows no errors across all of the above,
    including when audio autoplay is blocked (SC-009).

## Deploy

- Push the branch; deploy to Vercel. `main` must stay deployable at all times
  (constitution Principle VI).
