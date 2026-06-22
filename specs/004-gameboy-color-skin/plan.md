# Implementation Plan: GameBoy Color UI skin

**Branch**: `004-gameboy-color-skin` | **Date**: 2026-06-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-gameboy-color-skin/spec.md`

## Summary

Add a third, image-driven **GameBoy Color (`gbc`)** skin and make it the default presentation, while keeping the existing `16bit` and `dmg` themes as switchable alternatives. The skin has **two distinct color domains**: (1) the **console hardware** — chassis/body and physical controls (d-pad, A, B, Select, Start) — follows a **classic yellow GameBoy Color** aesthetic via images + CSS fallback; (2) the **on-screen UI** — screen background, option/selection screens, and the selector arrow/cursor — uses a cheerful **Super Mario Bros palette** (strong sky blue + brown accents) for nostalgia, applied as a background/accents retheme that keeps content legible (not a recolor of every element). Theme switching becomes a 3-way cycle on the existing THEME control. Pressed-button feedback is delivered via CSS state on the existing controls (no extra image pairs), honoring `prefers-reduced-motion`. Implementation is purely the existing front-end stack — CSS custom properties keyed on `data-theme`, static image assets under `public/`, and the existing preference store. No backend, contract, or data changes.

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS (≥ 20)  
**Primary Dependencies**: Next.js 16 (App Router), React 19, Tailwind CSS 3.4 (CSS custom properties keyed on `data-theme`), `next/image` for asset loading; existing `@serwist/next` PWA shell  
**Storage**: `localStorage` via existing `PreferenceStore` (`gp.prefs`); static image assets under `public/skins/gbc/` (no runtime image generation)  
**Testing**: Vitest + `@testing-library/react` (unit/component), Playwright (interaction / visual)  
**Target Platform**: Mobile-first installable PWA (portrait), modern evergreen browsers  
**Project Type**: Single Next.js web app (`src/`)  
**Performance Goals**: Skin visible < 3 s on typical mobile; pressed feedback < 100 ms; control animations at 60 fps; no flash of incorrect theme (pre-hydration script)  
**Constraints**: Offline-capable PWA; no backend/DB; portrait ≥ 360 px with no horizontal scroll; graceful CSS fallback when an asset fails to load; respect `prefers-reduced-motion`  
**Scale/Scope**: 3 themes; ~6 image assets; existing handful of screens reskinned via shared tokens; touches the console shell + theme/prefs layer only

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Spec-Driven Development First** — ✅ Spec + clarifications completed before this plan; scope bounded to the visual layer (no new info/actions). This is a P-stretch polish layer over the shipped P1 shell and does not reorder roadmap phases.
- **II. Read/Write Separation** — ✅ Pure presentation feature. No reads or writes added; no wallet/JWT/contract surface touched.
- **III. Experience-First, Minimally Functional** — ✅ Directly advances the retro-handheld experience on real data; existing functional screens are preserved (FR-009). Polish over new features, matching the principle.
- **IV. Real Gigaverse Data Only** — ✅ No data changes; all screens keep their real Gigaverse sources. New images are *UI chrome*, not race/pet data.
- **V. Faithful Colorful Retro Art Direction** — ✅. The hard rule is "MUST NOT default to monochrome Gameboy (DMG)." The new default is GameBoy **Color** — a rich, colorful handheld (yellow GBC hardware + Mario-palette screen), not monochrome — so the rule holds, and the DMG theme remains an optional toggle. Constitution v1.3.0 broadened Principle V to explicitly permit a GBC color skin as the default (and updated the phase ordering to include P4 GBC reskin), so this is now fully aligned — no advisory remaining.
- **VI. Always Ship-Ready** — ✅ Additive theme behind the existing switcher; if assets are missing the skin degrades to styled CSS controls, so `main` stays buildable/demoable. No experiment blocks the working demo.

**Result**: PASS (no violations; Principle V aligned via constitution v1.3.0).

## Project Structure

### Documentation (this feature)

```text
specs/004-gameboy-color-skin/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── asset-manifest.md   # The 6 DALL·E image prompts + technical specs
│   ├── theme-tokens.md     # CSS custom-property contract for the gbc theme
│   └── controls.md         # Pressed-state + accessibility interaction contract
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── globals.css                 # ADD [data-theme="gbc"] token block + skin asset vars + pressed/reduced-motion rules
│   └── layout.tsx                  # (uses PRE_HYDRATION_SCRIPT — no structural change)
├── components/console/
│   ├── Chassis.tsx                 # Render yellow-GBC image controls under gbc; pressed-state + CSS fallback
│   ├── ConsoleShell.tsx            # Pass cycle handler; mount skin background under gbc
│   ├── FocusCursor.tsx             # Selector arrow uses Mario red (--color-highlight) under gbc
│   └── screens/
│       └── SettingsScreen.tsx      # THEME control label/behavior for 3-way cycle
├── hooks/
│   └── useTheme.ts                 # toggle → cycle across 3 themes
└── lib/
    ├── theme/theme.ts              # ThemeId += "gbc"; default gbc; cycleTheme(); update PRE_HYDRATION_SCRIPT validation
    └── prefs/PreferenceStore.ts    # StoredPrefs.theme union += "gbc"; DEFAULTS.theme = "gbc"; parser accepts "gbc"

public/skins/gbc/                   # NEW — DALL·E-generated assets (chassis-bg, dpad, btn-a, btn-b, btn-start, btn-select)

tests/  (co-located *.test.ts(x) per existing convention)
├── theme cycle + default unit tests
├── prefs migration/parse tests
└── Chassis pressed-state + a11y label tests
```

**Structure Decision**: Single Next.js app (existing layout). This feature is confined to the theme/prefs layer (`src/lib/theme`, `src/lib/prefs`, `src/hooks/useTheme.ts`), the console shell components (`src/components/console/*`), the global stylesheet (`src/app/globals.css`), and a new static asset folder (`public/skins/gbc/`). No new top-level modules or services.

## Complexity Tracking

No constitution violations requiring justification.
