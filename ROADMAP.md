# 🎮 GiglingPocket — Roadmap

> A fictional 16-bit color handheld that turns **Gigling Racing** (onchain, by Gigaverse) into a portable console. Submission for the **GIGATHON 1 — Gigaverse Hackathon**.

---

## 📌 Overview

| Item | Value |
| --- | --- |
| **Project** | GiglingPocket (PWA / Web App) |
| **Hackathon** | GIGATHON 1 — Gigaverse Vibe Coding Hackathon |
| **Timeline** | 10-day window from **2026-06-15** → target submission **~2026-06-25** (today 2026-06-16 = day 2) |
| **Submission** | Google Form → https://forms.gle/nbs4a516hAUsQmEm8 |
| **Required demo** | Hosted link (Vercel/Netlify) + 30–90s video |
| **Stack** | Next.js + React + Tailwind CSS |
| **Methodology** | Spec-Driven Development (spec-kit, already configured in `.specify/`) |
| **Blockchain** | Abstract (mainnet chainId 2741 / testnet 11124) |

---

## 🎯 Concept

A **fictional 16-bit color handheld** (SNES / Mega Drive style — **not** monochrome Gameboy, to avoid alienating younger players) acting as an alternative client for Gigling Racing.

- Keeps the handheld concept: physical shell, D-pad, A/B buttons, boot screen, **SFX on every interaction**.
- The screen renders rich, colorful pixel art (256+ colors, shading, parallax).
- **Monochrome DMG theme** (classic Gameboy) as an unlockable toggle — a cheap easter egg.

### Two modes

| Mode | Wallet? | What it does |
| --- | --- | --- |
| 📺 **Spectator** ("Insert Coin / TV") | ❌ No | Power on and watch live races, sabotage notifications, ELO leaderboard, view any address's roster. Public APIs + Pusher only. |
| 🎮 **Player** ("Connect Wallet") | ✅ Abstract Wallet + JWT | My giglings, enter races (`joinRace`), claim rewards, and (stretch) hatch the egg. |

> **Architecture principle:** reads (public, no auth/gas) are strictly separated from writes (wallet + JWT). Each mode is an independently shippable vertical slice — if the week gets tight, the Spectator mode alone is already a complete, polished product.

---

## 🏆 Category strategy

Judging: **Execution 30% · Creativity 25% · Usefulness 20% · Gigaverse Alignment 20%** (explicit preference for Gigling Racing) **· Potential 5%**. Multi-domain projects get bonus consideration; the grand prize is **Best Overall**.

| Priority | Category | Why we fit |
| --- | --- | --- |
| 🎯 Primary | **4. Novel & Experimental** | Client/reskin of Gigling Racing on top of the underlying contracts. *(Category awards an aesthetic GLHFers NFT — perfect for a project all about aesthetics.)* |
| 🥈 Secondary | **1. Community & Social** | Spectator mode = live race spectator UI + sabotage notifications. |
| 🎨 Flavor | **3. Creative** | SFX on every interaction, pixel art, DMG theme. |
| 🌟 Endgame | **Best Overall** | Multi-domain project → $200 + SBT + **1/1 GLHFers "The Builder"**. |

---

## 🗺️ Phased plan (= spec-kit features)

| Phase | Feature | Content | Risk |
| --- | --- | --- | --- |
| **P1 — The "hardware"** | `001` | Console shell (chassis, D-pad, buttons, boot screen, pixel font, 16-bit palette, SFX) + installable PWA. | 🟢 Low |
| **P2 — Spectator mode** | `002` | Roster viewer (1→100+, virtualized scroll), race browser, **live race viewer (Pusher)** with **sabotage notifications**, ELO leaderboard. All read-only. | 🟡 Low/Medium |
| **P3 — Player mode** | `003` | Connect Abstract Wallet + login/JWT, "my giglings", `joinRace`, `claimReward`. Join demo via self-hosted `createRace`. | 🔴 High (auth/gas) |
| **P4 — GBC reskin (Novel & Experimental)** | `004` | Yellow **GameBoy Color** skin (default) built from DALL·E hardware images, with a Mario-palette screen + selector and pressed-button feedback; previous `16bit`/`dmg` themes retained as switchable options. Visual layer over existing screens (no new data/actions). | 🟢 Low |
| **P5 — Hatchery (stretch)** | `005` | Retro incubator screen + hatching Marcelo's **real egg**. Requires reverse-engineering the API (capturing browser requests). | 🔴 High (undocumented API) |

---

## 🔌 Technical integration (Gigling Racing / PetRacingSystem)

### Onchain — Abstract
- **PetRacingSystem** (mainnet): `0x16e0B3D6394CE7597D34b73f5E5Fb165fD74394E`
- Contract discovery: `https://gigaverse.io/api/contracts`
- Mainnet chainId **2741** · Testnet chainId **11124** (mirrors mainnet, faucet via Abstract docs)
- Lib: **viem** + `viem/chains` (`abstract`)
- Main writes: `createRace` (host), `joinRace` (call `getRaceJoinFee` first), `claimReward`

### REST API — base `https://gigaverse.io/api/racing`
**Public (no auth — basis of Spectator mode):**
- `GET /races`, `GET /race/{id}`, `GET /race-state?raceId=`
- `GET /pets/stats?ids=`, `GET /pets/{id}/stats`, `GET /races/{address}`
- `GET /leaderboard/elo`, `GET /stats`, `GET /host-eligibility/{address}`
- `POST /race/{id}/tick`

**Auth (JWT `Authorization: Bearer` — Player mode):**
- `GET /pets` (player's), use-item, items, chat, attestation

### Realtime — GigaSocket / Pusher (public channels, anonymous)
- `race-{raceId}` → `tick-advanced`, `race-broadcast`, **`item-submitted`** (boost/sabotage), `chat-message`
- `racing.lobby` → `race-updated`, `lobby-snapshot`
- `global.chat.racing`
- Private channels: `POST /api/gigasocket/pusher/auth`

### Gigling data
- **Stats:** Start, Speed, Stamina, Finish
- **Attributes:** gender, faction (8), rarity (Uncommon→Giga), track-condition preference, traits (1–3★)
- **Race phases:** 0 IDLE · 1 OPEN · 2 RESOLVING · 3 RESOLVED · 4 CANCELLED

---

## ✅ Builder resources (current state)
- Marcelo has **2 giglings + 1 unhatched egg** and **ETH on Abstract** (can demo with real data).
- JWT can be captured from browser logs; there is **dev access** and office hours on Discord.

---

## 📋 Submission requirements (final checklist)
- [ ] Project Name
- [ ] Short Description (what & why)
- [ ] Problem it Solves
- [ ] How it Uses Gigaverse APIs / Data
- [ ] Demo Link (hosted live app + 30–90s video)
- [ ] Repo / Build Link
- [ ] Future Potential (optional, encouraged)

---

## 🔗 Useful links
- Builder's Guide (Notion): GIGATHON Gigling Racing Builder Guide
- Docs: https://docs.gigaverse.io/gigling-racing/gigling-racing-overview
- Hatchery: https://docs.gigaverse.io/gigling-racing/gigling-egg-hatchery
- Discord: https://discord.gg/glhfers (channel `#pet-racing-builders`)
- Site: https://gigaverse.io/

---

## ⏭️ Next step
Write the **project constitution** (`.specify/memory/constitution.md`) → then `/specify` the **Feature 001** (console shell).
