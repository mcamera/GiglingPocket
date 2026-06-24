# Asset Prompts — Animated Race View

Image-generation prompts for the Gigling sprites, parallax layers, and track surfaces,
in a **Super Mario Bros.-style 8/16-bit side-scrolling platformer** look.
Targeted at OpenAI's image generator (`gpt-image-1` / DALL·E). All art is produced as
**static assets**; the runtime only animates/composites them.

> **Weather effects (snow / heat) are drawn in code** by the `WeatherOverlay` canvas —
> there are **no** `fx-*.png` assets. Do not generate snow or flame sprites.

---

## 0. Golden rules (apply to EVERY asset)

These rules exist because the first batch had **three recurring defects**: visible seams
when a strip looped, decorative elements bleeding into the runner band, and inconsistent
figure scale between factions. Every prompt below is written to prevent them.

1. **Seamless horizontal tiling is mandatory** for sky, crowd and track strips. The
   art must loop left↔right with **no visible seam, no hard cut, no abrupt change**.
   The pixels along the **right edge must continue naturally into the left edge** (as if
   the strip were wrapped into a cylinder). Always include in the prompt:
   `Seamless horizontally tileable; the left and right edges must connect perfectly with
   no seam, no border, no frame, no vignette, content bleeding off both edges.`
   **Verification:** duplicate the image side-by-side and confirm the join is invisible.

2. **Fixed safe zones / no overlap into the runner band.** Decorative details
   (fences, ice rims, banners, kerbs) must stay inside their declared band and **must not
   protrude** into neighbouring bands. The runners are composited by the engine into a
   dedicated middle band — keep it clean.

3. **Consistent scale & eye-line across factions.** All crowd strips share the **same
   figure height, same horizon/eye-line, same crowd density and same camera distance**, so
   that when the camera scrolls from one faction's stand into the next, the spectators line
   up at the same height. Treat every crowd strip as a **continuation of the same
   grandstand**, only re-themed per faction.

4. **Generate wide and long.** Make strips at least **4× the screen width** (long, varied
   content) so the loop does not visibly repeat during a race. Generate at 2–4× the target
   resolution and downscale **nearest-neighbor** for crisp pixels.

5. **Transparency workaround.** OpenAI cannot output transparent PNGs. For anything that
   needs transparency (giglings, finish line, **and the top band of the crowd strips**),
   request a **solid magenta `#FF00FF`** fill there; the runtime chroma-keys it out. Sky and
   track strips are **fully opaque**. Crowd strips are opaque except their **top magenta
   band** (back row → soft blend with the sky).

6. **No unwanted text.** The only text allowed anywhere is the **faction name on the crowd
   fence banners** (§3). No watermarks, no captions, no UI.

---

## 1. Shared style preamble (prepend to every prompt)

```
8-bit / 16-bit pixel art in the style of a classic NES Super Mario Bros. side-scrolling
platformer. Chunky readable pixels, limited bright saturated palette, bold dark outlines,
flat cel shading with simple dithering, no anti-aliasing, no gradients, no photorealism,
no watermark, no UI, no text (except where explicitly requested). Clean pixel grid,
side view (profile), strong silhouette readable at very small size.
```

---

## 2. Sky / background layer (top 35% of scene) — weather-driven

Shared across all races and factions; only the weather changes it. **3 variants.**
Each must be a **long, seamless, cloud-and-mountain landscape that tiles perfectly.**

> Files (on disk): `sky-average.png`, `sky-cold.png`, `sky-hot.png`
> (engine keys: `sky-clear`, `sky-snow`, `sky-heat`)

Base prompt:

```
[style preamble]
A long, seamless, horizontally tileable side-scrolling platformer SKY/BACKGROUND layer:
sky, distant mountain range, and far rolling hills. No characters, no track, no foreground
props. Very wide strip (at least 4:1). The left and right edges must connect perfectly with
no seam, no border, no frame — clouds and mountains continue off both edges and wrap around.
Vary the cloud and peak placement across the whole width so the loop is not obvious.
{WEATHER VARIANT}
```

- **Average / clear** (`sky-average.png`):
  ```
  Bright cheerful blue sky with fluffy white pixel-art clouds at varied heights, distant
  blue-grey mountain range, soft green far hills. Warm energetic daylight palette.
  ```
- **Cold / snowy** (`sky-cold.png`):
  ```
  Overcast pale grey-blue winter sky, heavy low clouds, dark grey mountains with white
  snow caps, snow-covered far hills. Muted greys, whites and pale blues. Bleak, cold.
  ```
- **Hot / scorching** (`sky-hot.png`):
  ```
  Reddish-orange heat-hazed sky, faint shimmer near the horizon, dark sienna arid rocky
  mountains, dry cracked bare hills. Reds, oranges, dusty yellows. Intense dry heat.
  ```

---

## 3. Fan crowd / mid layer (25% of scene) — faction-driven, parallax-stitched

The middle band is a continuous grandstand. As the camera crosses a segment boundary, one
faction's stand **scrolls off** and the next **scrolls in seamlessly** (the engine tiles
each faction's strip and places them end-to-end by world position — exactly like the sky
parallax). For that to look right, **all crowd strips must obey rule 0.3** (same scale,
same eye-line, same density) and **rule 0.1** (each strip tiles seamlessly on its own).

**Two special bands (same for every faction):**
- **Bottom — chain-link fence (alambrado):** a low chain-link/wire fence runs along the
  bottom of the crowd, in front of the spectators. The **faction name appears here**, on
  cloth banners/faixas tied to the fence (this is the primary place the name shows). The
  fence stays in the bottom portion only.
- **Top — magenta fade:** the **back row** of spectators sits against a band of solid
  magenta `#FF00FF` filling the top of the strip, so the engine can chroma-key it and blend
  the crowd's top edge softly into the sky behind. No hard top edge on the crowd.

> Files: `crowd-{faction}.png` — `crowd-neutral`, `crowd-crusader`, `crowd-overseer`,
> `crowd-athena`, `crowd-archon`, `crowd-foxglove`, `crowd-summoner`, `crowd-chobo`,
> `crowd-gigus`.

Base prompt (the **bracketed shared spec is identical for every faction** — only the
`{FACTION THEME}` line changes):

```
[style preamble]
A long, seamless, horizontally tileable side-scrolling platformer CROWD layer: a packed
stadium grandstand of cheering pixel-art spectators seen from the side. Very wide strip (at
least 4:1); the left and right edges connect perfectly with no seam, no frame, no vignette —
fans continue off both edges.

LAYOUT BANDS:
- TOP: the back row of spectators sits against a band of solid magenta #FF00FF filling the
  top of the strip (for chroma-key transparency / soft blend with the sky). No hard top edge.
- MIDDLE: tiered bleachers packed with cheering fans.
- BOTTOM: a low chain-link / wire fence (alambrado) in front of the crowd, with cloth
  banners/faixas tied to it clearly reading the faction name in large bold pixel letters.
  This fence is the PRIMARY place the faction name appears.

STRICT CONSISTENCY (must match all other crowd strips exactly): all spectators are the SAME
pixel height (small chibi figures, roughly 1/4 of the strip height), packed at the SAME
density on the SAME tiered bleacher rows, with the SAME horizon/eye-line, and the fence at
the SAME bottom height. Standardized camera distance. Do not vary figure scale.

DIVERSITY: a believable mixed crowd — people of many skin tones including dark-skinned Black
fans, elderly fans with grey hair, kids on shoulders, a few fans in silly costumes (animal
onesies, a wizard hat, a foam finger), and a couple of subtle pixel-art EASTER EGGS hidden
in the crowd: a little green alien, a small penguin, and one more fun cameo of your choice.
Keep easter eggs small and tasteful, blended into the crowd.

At most ONE OR TWO fans hold a small handheld sign — do not fill the crowd with signs; the
faction name belongs on the fence banners below. {FACTION THEME}
```

Faction themes (lore-driven; respect the faction colour). Master-character portraits exist
at `public/scene/master-*.png` for reference — echo each master's look in the front-row VIP.

The faction name goes on the **fence banners** (per the base prompt); the theme below only
sets the costumes/vibe and the colour of those banners.

| Faction | Colour | File | Theme (`{FACTION THEME}`) |
|---------|--------|------|---------------------------|
| Neutral | `#9CA3AF` grey | `crowd-neutral.png` | `Mixed neutral crowd in greys and whites; plain grey fence banners; casual relaxed fans.` |
| **Crusader** | `#FA4D4D` red | `crowd-crusader.png` | `Crowd of medieval warrior fans: red tabards, crusader knight helmets, foam swords and shields; red fence banners. Honor-and-steel energy, intense chanting. FEATURED: in the front row, a prominent VIP modeled on master-dith.png — a bare-chested muscular warrior with spiky dark hair, a red headband, and glowing flame-yellow eyes — drawn clearly larger and highlighted with a subtle glow so he stands out as the crowd's hero.` |
| **Overseer** | `#EB8575` coral | `crowd-overseer.png` | `Crowd of orderly law-enforcer fans in coral/salmon riot-style uniforms and visored helmets; coral fence banners; disciplined synchronized cheering, authority-and-order vibe.` |
| **Athena** | `#CC86CB` orchid | `crowd-athena.png` | `Crowd of strategist-scholar fans in orchid-purple togas and olive-leaf crowns; orchid fence banners; composed intellectual warrior-queen vibe.` |
| **Archon** | `#88FFEB` cyan | `crowd-archon.png` | `Crowd of cyberpunk fans in neon cyan/mint techwear with glowing visors; glowing cyan fence banners; futuristic data-and-speed vibe, neon city energy.` |
| **Foxglove** | `#78FD95` light green | `crowd-foxglove.png` | `Crowd of hooded alchemist fans in light-green cloaks with leaf and poison-vial motifs; green fence banners; secretive shadowy forest vibe.` |
| **Summoner** | `#FFC833` gold | `crowd-summoner.png` | `Crowd of devout cultist fans in golden-amber robes with glowing runes and candles; gold fence banners; reverent mystical chanting vibe.` |
| **Chobo** | `#FFFFFF` white | `crowd-chobo.png` | `Joyful crowd of pet-loving fans in white outfits, surrounded by cute pixel creatures and pets of all kinds; white fence banners; wholesome festive carnival vibe.` |
| **Gigus** | `#AB5EBE` purple | `crowd-gigus.png` | `Crowd of awe-struck fans bathed in purple cosmic light, star and circuit patterns on their clothes; glowing purple fence banners; godlike sentient-AI reverence vibe.` |

---

## 4. Track surface (runner band) — weather-driven, STRICT safe zones

This was the worst offender: fences and ice rims were drawn where the runners stand, so
giglings ended up sitting **on top of** a fence or an ice ledge, and the bottom lane fell
**outside** the running surface. Fix it by enforcing a **fixed three-band layout** that is
**identical across all three weather variants**, so the engine can place the lanes in the
same clean middle band every time.

> Files: `track-average.png`, `track-cold.png`, `track-hot.png`
> (engine keys: `track-clear`, `track-snow`, `track-heat`)

**Mandatory band layout (same for all 3 variants):**
- **Top ~15%** — a thin decorative far-edge strip (low barrier / kerb line). Stays in the
  top 15% only.
- **Middle ~70%** — the **clean running surface**. Flat, uniform, uncluttered, full-width.
  **Absolutely no fences, posts, rims, ledges, signs or props in this band** — runners are
  composited here and must sit flat on it. Optional faint horizontal lane guide lines only.
- **Bottom ~15%** — a thin decorative near-edge strip (kerb / frost rim / dust line). Stays
  in the bottom 15% only.

Base prompt:

```
[style preamble]
A seamless, horizontally tileable RACE TRACK GROUND STRIP seen from directly above-side, as a
flat running surface. STRICT three-band layout: top 15% is a thin decorative far-edge kerb,
the middle 70% is a COMPLETELY FLAT CLEAN uniform running surface with NO fences, posts,
rims, ledges or props of any kind (only optional faint horizontal lane lines), and the bottom
15% is a thin decorative near-edge kerb. Decorative details must stay strictly inside the top
and bottom 15% bands and must never enter the middle running band. Very wide strip; left and
right edges connect perfectly with no seam. No characters. {SURFACE VARIANT}
```

- **Average / paved** (`track-average.png`):
  ```
  Middle band: clean dark-grey asphalt / red rubberised athletics track with faint white
  dashed lane lines. Top & bottom kerbs: simple low white-and-red boundary line.
  ```
- **Hot / dirt** (`track-hot.png`):
  ```
  Middle band: flat dry compacted orange-brown dirt with subtle cracks. Top & bottom kerbs:
  thin dusty sand rim. Dry desert feel, but the running surface stays flat and uniform.
  ```
- **Cold / ice** (`track-cold.png`):
  ```
  Middle band: flat pale blue-white ice with faint frost lane lines and subtle glossy shine.
  Top & bottom kerbs: thin snowdrift / frost rim. Frozen feel, running surface flat and even.
  ```

---

## 5. Finish line (NEW) — vertical banner overlay

A single **vertical** checkered finish marker the engine draws at the end of the track
(world position = track length). Generate with a **magenta `#FF00FF` background** for keying.

> File: `finish-line.png` (engine key: `finish-line`)

```
[style preamble]
A single VERTICAL black-and-white checkered race FINISH LINE banner/pole, tall and thin,
spanning the full height of a race lane band, on a solid magenta #FF00FF background. Classic
chequered-flag pattern down a vertical post, optional small "FINISH" pennant at the top.
Crisp pixels, no other elements, no ground, no characters.
```

---

## 6. Gigling runner SPRITE SHEET — DONE (extracted from `body_T5.png`)

> **Resolution:** AI generation kept producing a childish 4-legged pony, so the runner sprite
> is now **extracted directly from `public/scene/body_T5.png`** (the canonical Gigling) — no
> generator needed. `body_T5.png` is a 64×64 grid; **grid row 2 (y 128–191) holds a clean
> 6-frame LEFT-TO-RIGHT side-profile gallop**, and the creature already wears a dark saddle.
>
> Build pipeline (already applied):
> 1. Crop `384×64+0+128` → the 6 side-profile run frames (already transparent, no key needed).
> 2. Desaturate → grey base; stack the strip twice (row 0 = run, row 1 = boost) → `384×128`
>    `gigling-sheet.png`.
> 3. Per faction: `-channel RGB -fill {COLOUR} -tint 100` (whole-body tint; the dark saddle
>    stays dark), quantize → `gigling-{faction}.png` (~1 KB each).
>
> The prompt below is kept only as a fallback if the sprite ever needs regenerating.

The Gigling must look **exactly like the creature in `public/scene/body_T5.png`** — a small
**llama / horse-like animal** with natural body proportions, a short mane and an alert head.
**NOT chibi** (no oversized cartoon head, no baby-foal look). It already wears a dark saddle.
All animation frames live in ONE image (a sprite sheet); the engine steps `background-position`
with CSS `steps()`. `body_T5.png` is multi-directional — we only need a **side profile facing
right**.

### 6.1 Sheet layout (fixed grid — the engine slices by cell)

```
One PNG sheet, with solid magenta #FF00FF filling every cell and all empty space.
Exactly 2 ROWS × 6 COLUMNS of equal cells, 64×64 px each (total sheet 384×128 px),
no gaps/padding between cells, no grid lines.
- ROW 0 = RUN cycle: 6 frames of the Gigling galloping in left-to-right side profile.
- ROW 1 = BOOST cycle: the same Gigling sprinting harder (6 frames) with speed lines + dust.
EVERY cell uses the SAME animal at the SAME size and the SAME ground baseline (the hooves
touch an identical floor line in all 12 cells) so the animation does not jitter. The animal is
centered horizontally in each cell and never crosses a cell edge.
```

### 6.2 Full prompt

```
[style preamble]
A pixel-art SPRITE SHEET of a single "Gigling" — a small llama / horse-like animal with
natural, believable proportions (NOT a chibi, NOT a big-headed cartoon), short mane, alert
head, four legs, stubby tail, exactly matching the creature design and pixel style of the
reference image. It wears a small RACING SADDLE on its back with a faction-coloured saddle
blanket/cloth underneath the saddle. Shown in LEFT-TO-RIGHT SIDE PROFILE only.

Layout: exactly 2 rows by 6 columns of 64×64 px cells (sheet 384×128 px). Solid flat magenta
#FF00FF background filling every cell and all empty space (used as a chroma key). No gridlines,
no gaps, no labels, no text.

Row 0 — a smooth 6-frame RUN gallop cycle (legs cycling through contact, push-off, passing,
reach), body bobbing slightly, leaning a little forward.
Row 1 — a 6-frame BOOST sprint cycle: same animal running faster and lower with white speed
lines trailing behind and small dust puffs under the hooves, determined expression.

Consistency is critical: identical animal, identical size, identical ground baseline in all 12
cells; centered in each cell; crisp nearest-neighbor pixels, bold dark outline.
Keep the BODY a natural light grey (like the reference) and make the SADDLE BLANKET a flat
solid pure white #FFFFFF — the white blanket is recolored per faction offline. Do NOT use pure
white anywhere else on the animal, and avoid magenta/pink tones on the animal, so both keys
stay clean.
```

### 6.3 Recoloring: faction colour goes on the saddle blanket

Image generators can't reliably output 9 sheets that differ only in colour, so generate **one
base sheet** (natural grey body + **pure-white saddle blanket**) and produce the faction
variants **offline**: chroma-key the magenta to transparency, then **recolor only the white
blanket** to each faction colour (the grey body and dark outline stay untouched). Frames are
therefore pixel-identical across factions; only the blanket changes — like jockey silks.

| Faction | File | Blanket colour |
|---------|------|----------------|
| (base)  | `gigling-sheet.png` | white source |
| Neutral | `gigling-neutral.png` | `#9CA3AF` |
| Crusader | `gigling-crusader.png` | `#FA4D4D` |
| Overseer | `gigling-overseer.png` | `#EB8575` |
| Athena | `gigling-athena.png` | `#CC86CB` |
| Archon | `gigling-archon.png` | `#88FFEB` |
| Foxglove | `gigling-foxglove.png` | `#78FD95` |
| Summoner | `gigling-summoner.png` | `#FFC833` |
| Chobo | `gigling-chobo.png` | `#FFFFFF` |
| Gigus | `gigling-gigus.png` | `#AB5EBE` |

> Why blanket-only (not whole-body): it keeps the animal looking natural/faithful to
> `body_T5.png` across all factions, while the saddle cloth carries the team colour. If you'd
> rather tint the **whole body** per faction instead, say so and the recolor step switches to a
> full-body tint.

> Alternative (hand-made): deliver the sheet already transparent (no magenta) and the engine
> still works — only the recolor step needs the white blanket to be isolatable.

### 6.4 Sending a reference image (recommended)

**Send `public/scene/body_T5.png` as the reference image** — it locks the Gigling's exact
design/proportions (the whole point of this round: faithful to it, NOT chibi) and gives far
better frame-to-frame consistency than text alone. Caveats:

- The reference Gigling is **pink/magenta**, which clashes with the magenta `#FF00FF` chroma
  key (the key would eat the animal). So explicitly ask for the **body recolored to natural
  light grey** (as §6.2 already says) and keep the magenta background — clean key, and the
  white saddle blanket stays isolatable for the faction recolor. (Alternatively switch the key
  colour to green `#00FF00`.)
- The reference has **no saddle** — instruct: `add a small racing saddle with a pure-white
  saddle blanket on its back.`
- A reference does **not** enforce the grid — keep the strict 2×6 / 64×64 / shared-baseline
  wording (§6.1). If the grid still comes out messy, harvest the good frames and assemble the
  sheet by hand.
- Add to the prompt: `Match the creature design and pixel-art style of the provided reference
  image, but redraw it in strict left-to-right side profile, body in natural light grey.`

---

## 7. Asset summary table

| Asset | File | Driven by | Notes |
|-------|------|-----------|-------|
| Sky — average | `public/scene/sky-average.png` | weather=average | Seamless blue sky + mountains |
| Sky — cold | `public/scene/sky-cold.png` | weather=cold | Seamless grey overcast + snow |
| Sky — hot | `public/scene/sky-hot.png` | weather=hot | Seamless red/arid |
| Crowd × 9 | `public/scene/crowd-{faction}.png` | segment faction | Standardized scale, parallax-stitched, diverse + easter eggs; name on bottom fence banners; magenta top band for blend |
| Track — average | `public/scene/track-average.png` | weather=average | 3-band, flat middle |
| Track — hot | `public/scene/track-hot.png` | weather=hot | 3-band, dirt middle |
| Track — cold | `public/scene/track-cold.png` | weather=cold | 3-band, ice middle |
| Finish line | `public/scene/finish-line.png` | end of track | Magenta bg, chroma-key |
| Gigling base sheet | `public/scene/gigling-sheet.png` | — | Faithful to body_T5 (not chibi) + saddle; 2×6 (run+boost), 384×128, grey body + white blanket |
| Gigling × 9 (faction) | `public/scene/gigling-{faction}.png` | runner faction | Offline: key magenta + recolor the white blanket per faction |

> Removed vs. previous version: `fx-snowflake.png`, `fx-flame.png` (weather effects are
> code-drawn and were intentionally deleted by the user).

---

## 8. Delivery checklist

- Opaque PNG for sky/track strips; crowd strips opaque except a magenta `#FF00FF` top band;
  magenta `#FF00FF` background for finish line & the gigling sheet.
- **Gigling sheet test**: confirm the 2×6 cells are exactly 64×64 with no padding and the feet
  share one baseline across all 12 cells (otherwise the run cycle jitters).
- **Tile test every strip**: duplicate side-by-side, confirm an invisible seam (rule 0.1).
- **Crowd consistency test**: lay all 9 crowd strips in a row — figure height, eye-line and
  density must match across factions (rule 0.3).
- **Track safe-zone test**: confirm the middle 70% of every track strip is empty of props,
  and the bottom lane of runners will sit fully inside it.
- Generate at 2–4× target size; downscale **nearest-neighbor**.
- Keep a shared limited palette across all assets for cohesion.
- Store everything under `public/scene/`.
