<div align="center">

# <img src="docs/gigling.png" alt="" width="100" align="top" /> <br> GiglingPocket

### _Gigaverse's onchain Gigling Racing, crammed into a fictional 16-bit pocket console._

**Boot it. Hear the chime. Feel the plastic.** It's the 90s again — except your handheld
is plugged straight into the Abstract blockchain.

[**▶️ Play the live demo → gigling-pocket.vercel.app**](https://gigling-pocket.vercel.app/)

🏆 _A [GIGATHON 1](https://gigaversehackathon.notion.site/GIGATHON-1-Gigaverse-Hackathon-June-26-37f60024e4c780ca948cccffc3cb3881) — Gigaverse Vibe Coding Hackathon entry (June '26)_

<br/>

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js%2016-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![viem + wagmi](https://img.shields.io/badge/viem%20%2B%20wagmi-1C1B1F?style=for-the-badge&logo=ethereum&logoColor=white)
![GigaSocket / Pusher](https://img.shields.io/badge/GigaSocket%20%2F%20Pusher-300D4F?style=for-the-badge&logo=pusher&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

> ## 📱 READ THIS FIRST: it's a phone, not a desktop
>
> GiglingPocket is a **mobile-first** experience, designed pixel-by-pixel to look and feel
> like a handheld you hold in two hands. **Open it on your phone** for the real thing.
>
> 👉 On desktop it still runs, but it's **not optimized for PC yet** — you'll get a
> giant handheld floating in the middle of your monitor. Charming? Maybe. Intended?
> Not quite. If you're on a laptop, pop open your browser's device toolbar (mobile view). You'll thank me. 🙏

---

## <img src="docs/gigling.png" alt="" width="30" align="top" /> What is this thing?

Gigling Racing is Gigaverse's onchain pet-racing game: little two-legged critters
("Giglings") sprint across themed tracks, factions clash, items fly, and rewards land
onchain. It's fun — but it lives in a browser tab like everything else.

**GiglingPocket asks a sillier, better question:** _what if it were a console you could
hold?_ So we built a whole fake handheld around it — chassis, D-pad, A/B buttons,
Start/Select, a boot sequence, chiptune music, and a CRT-ish screen — and wired the
inside straight into the real Gigaverse APIs and smart contracts.

It's a **spectator stand**, a **player cockpit**, and a **love letter to retro gaming**,
all at once. No emulator. Just vibes and `viem`.

<div align="center">

<img src="docs/race-screenshot.jpg" alt="A live Gigling race in full pixel-art glory" width="320" />

_A live race in full pixel-art glory — Giglings galloping across a faction-themed parallax track._

</div>

---

## ✨ The grand tour

### 👀 Spectator Mode — _no wallet, no friction_

Open the app and you're instantly watching the Gigaverse. Browse **every live race**,
peek at fields and statuses, dive into a race and **tune in live** as it unfolds in
real time over GigaSocket (Pusher). Scroll the **ELO leaderboard**, inspect any
**Gigling's roster** and stats. Zero login. Zero gas. Pure watching.

### 🏁 The Animated Race View

Each competitor is an **animated pixel-art Gigling**
galloping across a **multi-layer parallax track** in glorious Super-Mario-Bros.-era
style. The background **re-themes per faction segment** (8 factions!), a full-screen
**weather overlay** reacts to the race climate (🔥 hot winds & flames / ☀️ clear /
❄️ overcast snow), and the **camera follows the action**. Steer between runners with
the D-pad. It's a Gigling race, a platformer, and a fireworks show.

### 🎬 Animated Final Standings

When the race ends, results don't just dump on screen. They **slide up one by one**,
slowly for the podium (so you actually feel who won) and faster down the field. The
**top 3 get gold / silver / bronze frames and medals**, the winner's total time front
and center, and the runners-up's time deltas. Cue the victory music.

### 💸 Player Mode — _connect, race, claim (for real, onchain)_

Connect your **Abstract Global Wallet** and the handheld becomes _yours_: see **My
Giglings** with full stats and eligibility, **join open races** with a real
`joinRace` transaction (correct join fee, cooldown/lock checks and all), **leave**
before it locks, and **claim rewards** with `claimReward`. These are genuine onchain
writes against the live `PetRacingSystem` contract — not a mockup.

### 🎨 The GameBoy Color skin

The default look is a cheerful **yellow GBC handheld** with tactile buttons that
**press when you tap them**, framing a Super-Mario-blue screen. Don't like it?
**Cycle the theme** anytime (GBC → 16-bit → DMG green) with a single button.

### 🔊 Sound & music

A calm **menu loop**, an energetic **race loop**, and a celebratory **final-standings
track**, all switching automatically with context — plus crunchy per-interaction SFX.
Independent **MUSIC** and **SFX** volume controls in Settings, because we respect the
person sitting next to you on the bus.

### 📦 Installable PWA

Add it to your home screen and it launches fullscreen, like a
real app. No app store, no download bar, no 200MB. Just an icon and a mascot.

---

## 🕹️ How to operate your console

It plays exactly like the handheld it's pretending to be:

| Control             | On your phone     | On a keyboard (desktop)   |
| ------------------- | ----------------- | ------------------------- |
| **Move / navigate** | Tap the **D-pad** | Arrow keys or **W A S D** |
| **Confirm (A)**     | Tap **A**         | **Enter** or **Space**    |
| **Back (B)**        | Tap **B**         | **Escape**                |
| **Settings**        | Tap **START**     | _(on-screen button)_      |
| **Cycle theme**     | Tap **SELECT**    | _(on-screen button)_      |

> Following Game Boy tradition: **D-pad** moves the cursor, **A** confirms, **B** goes
> back, **START** opens Settings from anywhere, **SELECT** enables/disables the race HUD.  
> **First time?** Just power it on, let the boot chime play, and start mashing the D-pad.
> You'll figure it out — that's the whole point of a console.

---

## 🥚 Easter eggs

I hid a few little surprises in here, a boot sequence worth waiting for, and... well, we won't spoil the rest. 😏

**Think you can find them all?** Go poke around. The handheld rewards the curious.

---

## 🚀 Run it locally

You'll need **Node.js ≥ 20**.

```bash
git clone https://github.com/mcamera/GiglingPocket.git
cd GiglingPocket
npm install
npm run dev          # → http://localhost:3000
```

Then open `http://localhost:3000` **in your phone's mobile view** (browser DevTools →
device toolbar) for the intended experience.

### Other scripts

```bash
npm test             # run the unit tests (vitest) — 226 of them, all green ✅
npm run lint         # eslint
npm run build        # production build
```

### 🎥 Race recording & replay (dev-only superpower)

Spending daily race limits just to test the race view is no fun, so there's a built-in
recorder. Live races can be captured to `recordings/<session>/` and replayed at
`/dev/replay` entirely client-side — perfect for demos and development. **It's OFF by
default and never runs in production.**

To enable it, add to `.env.local` and restart the dev server:

```bash
NEXT_PUBLIC_RACE_RECORDING=1
```

Watch any race (spectator or player) to capture it, then open `/dev/replay`, pick a
session, and relive it. Leave the flag unset for normal use.

---

## 🔌 How it plugs into Gigaverse

GiglingPocket is **deeply** integrated with Gigaverse — not a skin over a screenshot.

- **📡 Public REST APIs** (`gigaverse.io/api/racing` & `giglingracing.com/api/racing`):
  live races, race state, Gigling profiles & stats, rosters by address, the ELO
  leaderboard, and payouts — all read **without auth**.
- **⛓️ Onchain writes via the `PetRacingSystem` contract** (Abstract, chainId 2741)
  using **`viem` + `wagmi` + Abstract Global Wallet**: `joinRace` (with correct
  `getRaceJoinFee`), `leaveRace`, and `claimReward`, including the contract's custom
  revert decoding (`WrongEntryFee`, `RaceFull`, `PetLocked`, …).
- **🧠 Reverse-engineered race semantics:** fee/distance presets → human race names
  ("Scouting Sprint"), special-event creators → special names, phase enum handling,
  and join-lobby filters that match the original game.

**Tech stack:** TypeScript · Next.js 16 (App Router) · React 19 · Tailwind CSS ·
`@serwist/next` (PWA) · `viem` / `wagmi` / Abstract Global Wallet · `pusher-js` ·
`@tanstack/react-query` & `react-virtual`. All assets optimized (skins PNG → WebP,
9MB → 0.37MB; audio re-encoded VBR).

---

## 🌍 Why a PWA grows the community

Here's the quiet superpower: **GiglingPocket is a Progressive Web App.**

- **No install friction.** No app store review, no 200MB download, no "are you sure?"
  dialog. A link is the whole onboarding. Share a URL, and someone is watching a race
  five seconds later — on **any** phone, any OS.
- **Spectators before players.** Anyone can watch live races with **zero wallet and
  zero gas**. That's the lowest-possible barrier for the curious crypto-skeptic friend
  — they get hooked on the _game_ first, the _chain_ second.
- **Home-screen presence.** Once added to the home screen, Gigaverse Racing lives as an
  icon between Instagram and WhatsApp — fullscreen, offline-capable, _yours_.
- **Instantly shareable virality.** Every race is a link. Every link is a potential
  new spectator. Retro nostalgia + a 5-second hook = the kind of thing people send to
  the group chat.

A handheld in everyone's pocket is, quite literally, the most reach a Gigaverse client
could ask for. 📲

---

## 🔮 The future: where the Pocket is headed

This is the launch cartridge, not the whole catalogue. On the roadmap:

- **🥚 Hatching** — bring the hatchery into the handheld: incubate and hatch new
  Giglings right from your pocket, with all the animated drama the final-standings
  screen taught us to love.
- **🧬 Breeding** — a full Gigling **breeding manager**: pair lineages, track traits,
  plan the next generation of champions.
- **🎓 Interactive tutorials & onboarding** — teach new players the mechanics
  (factions, items, betting, stats) _inside_ the console, turning the lowest-barrier
  client into the best teacher, too.
- **💰 A spectator betting platform** — prediction markets on live races, so watching
  isn't just fun, it's _thrilling_. Put your money where your favorite Gigling is.

Combine those and GiglingPocket grows from "a beautiful way to watch & race" into a
**complete pocket-sized Gigaverse ecosystem** — watch, race, hatch, breed, learn, and
bet, all from one little console.

---

## 🏆 GIGATHON 1 alignment

GiglingPocket is intentionally **multi-domain** — built for the **🌟 Best Overall**
spirit, while spanning several categories:

| Category                 | How GiglingPocket fits                                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Novel & Experimental** | A _full reskinned Gigling Racing client built on the underlying contracts_ — exactly the brief, as a fictional handheld console. |
| **Creative**             | GBC skin, animated parallax race scene, contextual chiptune music, dramatic final-standings reveal, AI-generated pixel art.      |
| **Community & Social**   | Wallet-free live spectator UI with real-time tune-in over GigaSocket.                                                            |
| **Player Tools**         | Roster & stats inspection, ELO leaderboard, eligibility checks, onchain join/leave/claim.                                        |

Built **solo**, **AI-assisted** (true to the vibe-coding spirit 🤖), and **shipped &
deployed** — 15 merged PRs, 226 passing tests, live on Vercel.

---

<div align="center">

### Made with 🕹️, ☕, and an unreasonable amount of nostalgia

**[▶️ Go play it →](https://gigling-pocket.vercel.app/)**

_GLHF, builders._ <img src="docs/gigling.png" alt="" width="22" align="middle" />

</div>
