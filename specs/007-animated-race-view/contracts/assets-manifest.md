# Contract: Scene Asset Manifest

Static pixel-art assets in **Super Mario Bros. style** (see `../assets-prompts.md` for the
generation prompts). Drop under `public/skins/scene/`. Every asset has a **code-drawn
placeholder** so the app builds and demos before art lands (Constitution VI).

> Format: PNG. Sprites transparent (or `#FF00FF`-keyed then cut). Backgrounds opaque and
> horizontally **seamless/tileable**. Author at 2–4× and downscale nearest-neighbor.

## Runner sprites
| Key | File | Notes |
|-----|------|-------|
| gigling-run | `scene/gigling-run.png` | Base run-cycle sheet, 2–4 frames, side profile, ~64px. |
| gigling-boost | `scene/gigling-boost.png` | Sprint/boost pose + aura (optional; can be CSS aura over base). |

Runner color: tint base sheet per faction color (`FACTION_COLORS`) or ship per-faction variants
`scene/gigling-run-{factionId}.png`. Fallback: base sheet + CSS color, then neutral default.

## Faction parallax backgrounds (8 + neutral)
Three layers each: `far`, `mid`, `near`. File pattern: `scene/bg-{factionId}-{layer}.png`.

| factionId | Name | Theme (see prompts) |
|-----------|------|---------------------|
| 1 | Crusader | purple castle ramparts |
| 2 | Overseer | blue watchtowers |
| 3 | Athena | teal temple/olive |
| 4 | Archon | amber desert canyons |
| 5 | Foxglove | green flower forest |
| 6 | Summoner | magenta ritual stones |
| 7 | Chobo | orange volcanic hills |
| 8 | Gigus | indigo cosmic arena |
| 0 | Neutral | grey grandstand/fence |

Minimum viable: a single `mid` layer per faction (or per-faction color wash over a shared
silhouette) is acceptable for the first pass; add `far`/`near` for depth as time allows.

## Track ground
| Key | File | Notes |
|-----|------|-------|
| track-ground | `scene/track-ground.png` | Seamless side-view running lane + fence edge. |

## Weather accents (optional — particles are code-driven)
| Key | File | Notes |
|-----|------|-------|
| flame | `scene/fx-flame.png` | Small flame tongues for `heat` accents. |
| snowflake | `scene/fx-snowflake.png` | Optional snowflake sprite for `cold` (can be code-drawn). |
| snow/wind | (code) | Snowflakes + cold-wind gusts + grey overcast tint drawn on canvas; no asset required. |

## Integration rules
- Loader resolves `scene/...` keys; on 404/missing, render the placeholder (no thrown error).
- Keep a shared limited palette across assets for cohesion and to match the GBC screen tokens.
- Verify backgrounds tile seamlessly before committing (duplicate side-by-side, check seam).
- Store under `public/skins/scene/` following the existing `public/skins/gbc/` convention.

## Priority for the 2-day window
1. Base `gigling-run` sheet (+ CSS tint) and `track-ground`.
2. Per-faction `mid` background (color/silhouette).
3. Weather: snow+cold-wind + heat (code) — already prototyped.
4. Polish: `far`/`near` layers, `gigling-boost`, `fx-flame`.
