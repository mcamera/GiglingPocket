<div align="center">

# 🎮 GiglingPocket

### *Gigaverse's onchain Gigling Racing, crammed into a fictional 16-bit pocket console.*

**Boot it. Hear the chime. Feel the plastic.** It's the 90s again — except your handheld
is plugged straight into the Abstract blockchain.

[**▶️ Play the live demo → gigling-pocket.vercel.app**](https://gigling-pocket.vercel.app/)

🏆 *A [GIGATHON 1](https://docs.gigaverse.io/gigling-racing/gigling-racing-overview) — Gigaverse Vibe Coding Hackathon entry (June '26)*

</div>

---

> ## 📱 READ THIS FIRST: it's a phone, not a desktop
>
> GiglingPocket is a **mobile-first** experience, designed pixel-by-pixel to look and feel
> like a handheld you hold in two hands. **Open it on your phone** for the real thing.
>
> 👉 On desktop it still runs, but it's **not optimized for PC yet** — you'll get a
> giant handheld floating in the middle of your monitor. Charming? Maybe. Intended?
> Not quite. If you're on a laptop, pop open your browser's device toolbar (mobile view)
> or just scan the QR and grab your phone. You'll thank us. 🙏

---

## 🐎 What is this thing?

Gigling Racing is Gigaverse's onchain pet-racing game: little two-legged critters
("Giglings") sprint across themed tracks, factions clash, items fly, and rewards land
onchain. It's fun — but it lives in a browser tab like everything else.

**GiglingPocket asks a sillier, better question:** *what if it were a console you could
hold?* So we built a whole fake handheld around it — chassis, D-pad, A/B buttons,
Start/Select, a boot sequence, chiptune music, and a CRT-ish screen — and wired the
inside straight into the real Gigaverse APIs and smart contracts.

It's a **spectator stand**, a **player cockpit**, and a **love letter to retro gaming**,
all at once. No emulator. No ROM. Just vibes and `viem`.

<div align="center">

<img src="docs/race-screenshot.jpg" alt="A live Gigling race in full pixel-art glory" width="320" />

*A live race in full pixel-art glory — Giglings galloping across a faction-themed parallax track.*

</div>

---

## ✨ The grand tour

### 👀 Spectator Mode — *no wallet, no friction*
Open the app and you're instantly watching the Gigaverse. Browse **every live race**,
peek at fields and statuses, dive into a race and **tune in live** as it unfolds in
real time over GigaSocket (Pusher). Scroll the **ELO leaderboard**, inspect any
**Gigling's roster** and stats. Zero login. Zero gas. Pure watching.

### 🏁 The Animated Race View — *the showstopper*
Forget dots sliding on a line. Each competitor is an **animated pixel-art Gigling**
galloping across a **multi-layer parallax track** in glorious Super-Mario-Bros.-era
style. The background **re-themes per faction segment** (8 factions!), a full-screen
**weather overlay** reacts to the race climate (🔥 hot winds & flames / ☀️ clear /
❄️ overcast snow), and the **camera follows the action**. Steer between runners with
the D-pad. It's a horse race, a platformer, and a fireworks show.

### 🎬 Animated Final Standings — *the drama*
When the race ends, results don't just dump on screen. They **slide up one by one**,
slowly for the podium (so you actually feel who won) and faster down the field. The
**top 3 get gold / silver / bronze frames and medals**, the winner's total time front
and center, and the runners-up's time deltas. Cue the victory music.

### 💸 Player Mode — *connect, race, claim (for real, onchain)*
Connect your **Abstract Global Wallet** and the handheld becomes *yours*: see **My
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
Add it to your home screen and it launches **fullscreen, offline-capable**, like a
real app. No app store, no download bar, no 200MB. Just an icon and a mascot.

---

## 🕹️ How to operate your console

It plays exactly like the handheld it's pretending to be:

| Control | On your phone | On a keyboard (desktop) |
| --- | --- | --- |
| **Move / navigate** | Tap the **D-pad** | Arrow keys or **W A S D** |
| **Confirm (A)** | Tap **A** | **Enter** or **Space** |
| **Back (B)** | Tap **B** | **Escape** |
| **Settings** | Tap **START** | *(on-screen button)* |
| **Cycle theme** | Tap **SELECT** | *(on-screen button)* |

> Following Game Boy tradition: **D-pad** moves the cursor, **A** confirms, **B** goes
> back, **START** opens Settings from anywhere, **SELECT** cycles the visual theme.

**First time?** Just power it on, let the boot chime play, and start mashing the D-pad.
You'll figure it out — that's the whole point of a console.

---

## 🥚 Easter eggs

We hid a few little surprises in here. Special races with special names, a secret
third theme, a boot sequence worth waiting for, and... well, we won't spoil the rest. 😏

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
- **⚡ Realtime via GigaSocket (Pusher):** live race ticks, broadcasts, item events
  and lobby updates, subscribed anonymously on public channels.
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
  — they get hooked on the *game* first, the *chain* second.
- **Home-screen presence.** Once added to the home screen, Gigaverse Racing lives as an
  icon between Instagram and WhatsApp — fullscreen, offline-capable, *yours*.
- **Instantly shareable virality.** Every race is a link. Every link is a potential
  new spectator. Retro nostalgia + a 5-second hook = the kind of thing people send to
  the group chat.

A handheld in everyone's pocket is, quite literally, the most reach a Gigaverse client
could ask for. 📲

---

## 🔮 The future: where the Pocket is headed

This is the launch cartridge, not the whole catalogue. On the roadmap:

- **🥚 HATCHING** — bring the hatchery into the handheld: incubate and hatch new
  Giglings right from your pocket, with all the animated drama the final-standings
  screen taught us to love.
- **🧬 BREEDING** — a full Gigling **breeding manager**: pair lineages, track traits,
  plan the next generation of champions.
- **🎓 Interactive tutorials & onboarding** — teach new players the mechanics
  (factions, items, betting, stats) *inside* the console, turning the lowest-barrier
  client into the best teacher, too.
- **💰 A spectator betting platform** — prediction markets on live races, so watching
  isn't just fun, it's *thrilling*. Put your money where your favorite Gigling is.

Combine those and GiglingPocket grows from "a beautiful way to watch & race" into a
**complete pocket-sized Gigaverse ecosystem** — watch, race, hatch, breed, learn, and
bet, all from one little console.

---

## 🏆 GIGATHON 1 alignment

GiglingPocket is intentionally **multi-domain** — built for the **🌟 Best Overall**
spirit, while spanning several categories:

| Category | How GiglingPocket fits |
| --- | --- |
| **Novel & Experimental** | A *full reskinned Gigling Racing client built on the underlying contracts* — exactly the brief, as a fictional handheld console. |
| **Creative** | GBC skin, animated parallax race scene, contextual chiptune music, dramatic final-standings reveal, AI-generated pixel art. |
| **Community & Social** | Wallet-free live spectator UI with real-time tune-in over GigaSocket. |
| **Player Tools** | Roster & stats inspection, ELO leaderboard, eligibility checks, onchain join/leave/claim. |

Built **solo**, **AI-assisted** (true to the vibe-coding spirit 🤖), and **shipped &
deployed** — 15 merged PRs, 226 passing tests, live on Vercel.

---

<div align="center">

### Made with 🕹️, ☕, and an unreasonable amount of nostalgia.

**[▶️ Go play it →](https://gigling-pocket.vercel.app/)**

*GLHF, builders.* 🐎

</div>
