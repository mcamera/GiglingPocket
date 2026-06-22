# GBC skin assets

Drop the six yellow-GameBoy-Color PNGs here. The skin works without them (controls
fall back to CSS), but these provide the real handheld look.

| File | Region | Dimensions | Transparency |
|------|--------|------------|--------------|
| `chassis-bg.png` | console body + screen bezel | 1080×1920 (9:16) | opaque |
| `dpad.png` | directional pad | 480×480 | transparent |
| `btn-a.png` | A button | 256×256 | transparent |
| `btn-b.png` | B button | 256×256 | transparent |
| `btn-start.png` | Start pill | 320×140 | transparent |
| `btn-select.png` | Select pill | 320×140 | transparent |

Generation prompts and full technical specs:
`specs/004-gameboy-color-skin/contracts/asset-manifest.md`

Pressed states are **not** assets — they are derived from each idle image via CSS.
