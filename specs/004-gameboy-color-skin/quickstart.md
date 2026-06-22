# Quickstart: GameBoy Color UI skin

## Prerequisites

- Repo on branch `004-gameboy-color-skin`.
- `npm install` done.

## 1. Generate & drop in the assets

1. Open `contracts/asset-manifest.md`, copy each of the 6 DALL·E prompts, generate the images.
2. Export as PNG with the exact filenames and transparency listed.
3. Place them in `public/skins/gbc/`:
   ```
   public/skins/gbc/chassis-bg.png
   public/skins/gbc/dpad.png
   public/skins/gbc/btn-a.png
   public/skins/gbc/btn-b.png
   public/skins/gbc/btn-start.png
   public/skins/gbc/btn-select.png
   ```
   (The skin works without them — controls fall back to CSS — so you can wire the code first.)

## 2. Code changes (see plan.md → Project Structure)

- `src/lib/theme/theme.ts` — add `"gbc"` to `ThemeId`, default `gbc`, replace `toggleTheme` with `cycleTheme` (order `gbc → 16bit → dmg → gbc`), update `PRE_HYDRATION_SCRIPT` to accept/apply `gbc`.
- `src/lib/prefs/PreferenceStore.ts` — widen `theme` union, `DEFAULTS.theme = "gbc"`, parser accepts `"gbc"`.
- `src/app/globals.css` — add the `[data-theme="gbc"]` block per `contracts/theme-tokens.md`: **Mario** screen-domain tokens (`--color-screen` sky blue, `--color-ground` brown, `--color-highlight` red) + **yellow-GBC** hardware fallback tokens (`--color-chassis` yellow, `--color-btn-*` dark grey) + `--skin-*` URLs; plus pressed-state + `prefers-reduced-motion` rules per `contracts/controls.md`.
- `src/components/console/Chassis.tsx` — render the yellow-GBC `--skin-*` images under `gbc` with CSS fallback; add pressed-state handling for d-pad/A/B/Select/Start.
- `src/components/console/FocusCursor.tsx` — selector arrow uses `--color-highlight` (Mario red) so the on-screen selection reads as nostalgic Mario.
- `src/hooks/useTheme.ts` — use `cycleTheme`.
- `src/components/console/screens/SettingsScreen.tsx` — THEME control shows current label and cycles.
- `src/components/console/ConsoleShell.tsx` → `handleIntent` — START toggles the Settings menu from any screen; SELECT cycles the theme globally (FR-015).

## 3. Run

```bash
npm run dev      # webpack dev server
```

- Fresh load (clear `localStorage` `gp.prefs`) → GBC skin by default.
- Settings → THEME → cycles GBC → 16-BIT → DMG → GBC.
- Press d-pad / A / B / Select / Start → visible pressed feedback; action still fires.

## 4. Verify (maps to spec Success Criteria)

```bash
npm test         # vitest: theme default/cycle, prefs migration, Chassis pressed-state + a11y
npm run lint
```

Manual checks:
- **SC-001**: first load shows GBC chassis + framed screen + 4 control clusters.
- **SC-003**: pick a theme, reload → same theme, no flash.
- **SC-004**: each of the 8 controls shows pressed feedback (touch/mouse/keyboard).
- **SC-005**: usable at 360 px width, no horizontal scroll.
- **SC-006**: temporarily remove a `public/skins/gbc/*.png` → control still visible/labeled/operable.
- Reduced-motion (OS setting) → pressed feedback visible but not animated.

## 5. Done when

`npm test && npm run lint` pass, all SC checks above pass, and `main` stays buildable/deployable with the skin behind the existing theme switcher.
