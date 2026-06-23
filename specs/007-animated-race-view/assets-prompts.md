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

## 6. Gigling runner sprite (base) — TODO (not yet generated)

A Gigling is a small, cute **two-legged, horse-like pet** (a chibi foal that runs on two
legs). Single clean side-profile running pose on a **magenta `#FF00FF`** background:

```
[style preamble]
A single cute two-legged horse-like creature ("Gigling") in left-to-right side profile,
mid-gallop running pose, leaning slightly forward, two sturdy legs mid-stride, small head
with short mane and one big friendly eye, stubby tail. Centered, full body with small margin.
Solid flat magenta #FF00FF background. Roughly 64x64 px subject, crisp nearest-neighbor pixels.
```

- **Faction colour variants** — same wording, append:
  `Body palette based around {FACTION_COLOUR} with darker outline and lighter highlight.`
- **Boost pose** (`gigling-boost.png`): `...same Gigling sprinting hard with speed lines,
  small dust under the hooves, a subtle glowing aura outline, determined eyes.`

Faction colours (canonical — use these everywhere):

| Faction | Colour |
|---------|--------|
| Crusader | `#FA4D4D` |
| Overseer | `#EB8575` |
| Athena | `#CC86CB` |
| Archon | `#88FFEB` |
| Foxglove | `#78FD95` |
| Summoner | `#FFC833` |
| Chobo | `#FFFFFF` |
| Gigus Maximus | `#AB5EBE` |
| Neutral | `#9CA3AF` |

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
| Gigling run | `public/scene/gigling-run.png` | — | TODO, magenta bg |
| Gigling boost | `public/scene/gigling-boost.png` | boosted=true | TODO, magenta bg |

> Removed vs. previous version: `fx-snowflake.png`, `fx-flame.png` (weather effects are
> code-drawn and were intentionally deleted by the user).

---

## 8. Delivery checklist

- Opaque PNG for sky/track strips; crowd strips opaque except a magenta `#FF00FF` top band;
  magenta `#FF00FF` background for finish line & giglings.
- **Tile test every strip**: duplicate side-by-side, confirm an invisible seam (rule 0.1).
- **Crowd consistency test**: lay all 9 crowd strips in a row — figure height, eye-line and
  density must match across factions (rule 0.3).
- **Track safe-zone test**: confirm the middle 70% of every track strip is empty of props,
  and the bottom lane of runners will sit fully inside it.
- Generate at 2–4× target size; downscale **nearest-neighbor**.
- Keep a shared limited palette across all assets for cohesion.
- Store everything under `public/scene/`.
