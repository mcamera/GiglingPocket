# Contract: GBC Theme Tokens (`globals.css`)

The `gbc` skin is defined entirely by a new `[data-theme="gbc"]` block added to `src/app/globals.css`, alongside the existing `[data-theme="16bit"]` and `[data-theme="dmg"]` blocks. Two token groups.

## 1. Palette tokens — two domains (same names every component already uses)

Setting these re-paints the app with no per-screen edits. The values split into a **Mario screen** domain and a **yellow-GBC hardware** domain (tune to WCAG AA during impl).

```css
[data-theme="gbc"] {
  /* --- SCREEN domain: Mario Bros (background, option screens, selector arrow) --- */
  --color-screen:     #5C94FC; /* classic Mario sky blue — dominant screen background */
  --color-ground:     #8B4513; /* pronounced brown — ground/accents (NEW token, optional) */
  --color-ink:        #FFFFFF; /* white text on blue (Mario HUD) */
  --color-ink-muted:  #F8D878; /* coin yellow */
  --color-highlight:  #E84C30; /* Mario red — drives selector arrow (FocusCursor) + active selection */

  /* --- HARDWARE domain: yellow GameBoy Color (CSS fallback; images normally cover) --- */
  --color-chassis:    #FFD23F; /* Dandelion-yellow GBC body (fallback if --skin-chassis absent) */
  --color-btn-face:   #6E2742; /* classic GBC dark-maroon button (fallback) */
  --color-btn-shadow: #3A1424;
  --color-btn-action: #6E2742;
  --color-btn-label:  #FFF8E7;
}
```

> `--color-ground` is new and optional; if added, document it where the other tokens are defined. All other names already exist.
> Intent: in-screen UI evokes **Mario** (FR-006); chassis + buttons evoke **yellow GBC** (FR-014). The hardware color tokens are fallback only because the controls normally render from the yellow-GBC images below.

## 2. Skin asset URL tokens (gbc-only)

Unset on `16bit`/`dmg` so those themes keep CSS controls. Presence of a value switches `Chassis.tsx` to image rendering; absence (or a failed load) → CSS fallback (FR-011).

```css
[data-theme="gbc"] {
  --skin-chassis: url("/skins/gbc/chassis-bg.png");
  --skin-dpad:    url("/skins/gbc/dpad.png");
  --skin-a:       url("/skins/gbc/btn-a.png");
  --skin-b:       url("/skins/gbc/btn-b.png");
  --skin-start:   url("/skins/gbc/btn-start.png");
  --skin-select:  url("/skins/gbc/btn-select.png");
}
```

## 3. Contract guarantees

- **Additive**: no existing token values for `16bit`/`dmg` change.
- **Default**: `:root` continues to provide a safe default set; the *active* default theme is selected by `data-theme="gbc"` applied via the pre-hydration script + prefs default (not by `:root`).
- **No flash**: `PRE_HYDRATION_SCRIPT` must accept `gbc` (and apply it as the fallback when no/invalid stored theme) so the first paint already has `data-theme="gbc"`.
- **Token stability**: component code references token *names* only; swapping themes never requires component edits.
