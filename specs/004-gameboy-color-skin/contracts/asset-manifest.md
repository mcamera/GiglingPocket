# Contract: GBC Skin Asset Manifest + DALL·E Prompts

> **Implemented approach (2026-06-22):** the chassis art (`chassis-bg.png`) provides
> the body with **sculpted recessed wells** (empty), and the **button images sit
> inside those wells**: `dpad`, `btn-a`, `btn-b`, `btn-start`, `btn-select` are
> positioned over the wells by `Chassis.tsx` → `REGION` (percentages of the art),
> with the screen rendered in the bezel and d-pad direction hit-zones over the arms.
> All seven images are used.
>
> **Transparency note:** button images MUST have a transparent background so they
> seat cleanly in the wells. The first generated set was exported on a white
> background; we auto-removed it (edge flood-fill keying) into `*-cut.png`, which is
> what the app loads. If you regenerate the buttons with real transparency, save
> them directly as `*-cut.png` (or update the paths in `Chassis.tsx` → `SKIN`).

Six images. Generate each in DALL·E, export as **PNG**, name exactly as the `file` column, and drop into `public/skins/gbc/`. If any file is missing the app falls back to CSS-rendered controls (FR-011), so you can integrate incrementally.

**Important — what these images are:** these are the **console hardware** (chassis + physical buttons), which must look like a **classic yellow GameBoy Color** (the "Dandelion" yellow handheld). The cheerful **Mario Bros** palette is **NOT** baked into these images — it lives only in the on-screen UI (background, option screens, selector arrow), which the app renders with CSS tokens, not images. So: **hardware = yellow GBC; screen = Mario (no asset needed).**

**Global art direction (applies to every prompt):** classic GameBoy-Color "Dandelion" look — bright glossy **yellow plastic** body (`#FFD23F`), **dark grey** round action buttons (`#3A3A3A`), near-**black d-pad**, **grey** rubber Start/Select pills. Flat retro 16-bit vector look, bold clean outlines, soft cel shading, glossy plastic highlights, no photorealism, no text/letters baked in unless specified, no drop shadows outside the object, centered single subject.

> DALL·E note: request a **transparent background** explicitly where stated. If your DALL·E variant cannot produce transparency, generate on a flat magenta `#FF00FF` background and key it out, or crop. Square canvas requested where the tool only offers 1:1; trim to the listed aspect afterward.

---

## 1. `chassis-bg.png` — Console body / background

- **Region**: full-screen handheld body behind the screen and controls.
- **Dimensions**: 1080 × 1920 px (9:16 portrait). **Opaque.**
- **Layout intent**: upper ~45% has a recessed dark screen bezel/window (the game renders inside it via the app, so leave the inner window area a flat dark inset the UI can sit over); lower ~55% has shaded circular/cross recesses suggesting wells for a d-pad (lower-left) and A/B buttons (lower-right), plus two small angled pill recesses near center-bottom for Select/Start. The actual interactive controls are layered on top by the app — these recesses are decorative guides only.

**Prompt:**
```
A vertical portrait illustration of a cute retro handheld game console body in the classic GameBoy Color "Dandelion" style: bright glossy yellow plastic (#FFD23F) with subtle darker-yellow shading and a small colored power LED. In the upper portion, a large recessed dark screen bezel window with rounded corners and a subtle inner shadow (the screen area is flat near-black, empty, ready for content). In the lower portion, sculpted recessed wells: a cross/plus-shaped indentation on the lower left for a directional pad, two round button wells on the lower right, and two small angled pill-shaped slots in the lower center. Flat 16-bit vector style, bold clean outlines, soft cel shading, glossy plastic highlights, no text, no buttons drawn inside the wells, centered, filling the whole frame. 9:16 portrait.
```

---

## 2. `dpad.png` — Directional pad

- **Region**: lower-left control cluster.
- **Dimensions**: 480 × 480 px, square. **Transparent background.**

**Prompt:**
```
A single retro game-console directional pad (D-pad), plus/cross shaped, viewed top-down and centered. Near-black dark grey plastic (#2A2A2A) like a classic GameBoy Color d-pad, with soft cel shading, glossy highlights, subtle engraved directional arrows on each arm, slightly raised 3D look. Flat 16-bit vector style with bold clean outlines. Transparent background, single object only, no console body, no text, centered, square framing.
```

---

## 3. `btn-a.png` — A button

- **Region**: lower-right, primary action.
- **Dimensions**: 256 × 256 px, square. **Transparent background.**

**Prompt:**
```
A single round retro game-console action button, viewed top-down and centered. Classic GameBoy Color dark grey plastic (#3A3A3A), circular, slightly domed with glossy highlight and soft cel shading, raised 3D look with a subtle ring base. A bold cream-white capital letter "A" centered on the button face. Flat 16-bit vector style, clean outlines. Transparent background, single object only, no console body, centered, square framing.
```

---

## 4. `btn-b.png` — B button

- **Region**: lower-right, secondary action.
- **Dimensions**: 256 × 256 px, square. **Transparent background.**

**Prompt:**
```
A single round retro game-console action button, viewed top-down and centered. Classic GameBoy Color dark grey plastic (#3A3A3A), circular, slightly domed with glossy highlight and soft cel shading, raised 3D look with a subtle ring base. A bold cream-white capital letter "B" centered on the button face. Flat 16-bit vector style, clean outlines. Transparent background, single object only, no console body, centered, square framing.
```

---

## 5. `btn-start.png` — Start button

- **Region**: center-bottom pill.
- **Dimensions**: 320 × 140 px (≈ 16:7 pill). **Transparent background.**

**Prompt:**
```
A single small oblong pill-shaped retro game-console button lying flat at a slight angle, viewed top-down and centered. Medium grey rubber (#6B6B6B) like a classic GameBoy Color Start/Select button, slightly raised with soft cel shading and a subtle highlight. The word "START" in a tiny bold dark pixel-style font centered on the button. Flat 16-bit vector style, clean outlines. Transparent background, single object only, no console body, horizontal pill orientation, centered.
```

---

## 6. `btn-select.png` — Select button

- **Region**: center-bottom pill.
- **Dimensions**: 320 × 140 px (≈ 16:7 pill). **Transparent background.**

**Prompt:**
```
A single small oblong pill-shaped retro game-console button lying flat at a slight angle, viewed top-down and centered. Medium grey rubber (#6B6B6B) like a classic GameBoy Color Start/Select button, slightly raised with soft cel shading and a subtle highlight. The word "SELECT" in a tiny bold dark pixel-style font centered on the button. Flat 16-bit vector style, clean outlines. Transparent background, single object only, no console body, horizontal pill orientation, centered.
```

---

## Pressed states — NOT separate assets

Do **not** generate pressed/depressed versions. The app derives the pressed look from each idle image via CSS (`translateY` + `brightness(0.8)` + inset shadow), with an instant non-animated variant under `prefers-reduced-motion`. See `contracts/controls.md` and `research.md` D2/D3.

## Acceptance for assets

- All six files present in `public/skins/gbc/` with exact names and listed transparency.
- Each control image is a centered single object with no console body bleed (except `chassis-bg.png`).
- Hardware reads as a classic **yellow GameBoy Color** (yellow body, dark-grey A/B, dark d-pad, grey Start/Select). The Mario palette is NOT in these images — it lives in the on-screen UI (rendered by the app).
