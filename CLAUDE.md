# GiglingPocket Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-06-24

## Active Technologies
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js (App Router) + React, Tailwind CSS, `@serwist/next` (001-console-shell)
- 002-spectator-mode: + `pusher-js` (GigaSocket realtime), `@tanstack/react-virtual` (roster windowing); reads via public Gigaverse REST `…/api/racing`. No backend/DB; no wallet (read-only).
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router) + React 19, Tailwind CSS; existing (003-player-mode)
- N/A — no backend/DB. Wallet session lives in the wallet provider/React context; (003-player-mode)
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4 (CSS custom properties keyed on `data-theme`), `next/image` for asset loading; existing `@serwist/next` PWA shell (004-gameboy-color-skin)
- `localStorage` via existing `PreferenceStore` (`gp.prefs`); static image assets under `public/skins/gbc/` (no runtime image generation) (004-gameboy-color-skin)
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4; existing (007-animated-race-view)
- `localStorage` via existing `PreferenceStore` (reduced-motion / theme only). Static (007-animated-race-view)
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4, Web Audio API (browser-native); `ffmpeg`/`libmp3lame` as a one-off asset build tool (not a runtime dependency) (008-background-music)
- `localStorage` via existing `LocalPreferenceStore` (`gp.prefs`); static audio assets under `public/music/` (008-background-music)
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4; `Press Start 2P` local pixel font (`next/font/local`); existing `LocalPreferenceStore` (`gp.prefs`); existing `useLiveRace` hook + `Race`/`Standing` types (009-animated-final-standings)
- None new. Reduced-motion read via `window.matchMedia("(prefers-reduced-motion: reduce)")` (existing `useReducedMotion` pattern in `RaceScene.tsx`) (009-animated-final-standings)

## Project Structure

```text
src/
tests/
```

## Commands

npm test && npm run lint

## Code Style

TypeScript 5.x on Node.js LTS (≥ 20): Follow standard conventions

## Recent Changes
- 009-animated-final-standings: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4; `Press Start 2P` local pixel font (`next/font/local`); existing `LocalPreferenceStore` (`gp.prefs`); existing `useLiveRace` hook + `Race`/`Standing` types
- 008-background-music: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4, Web Audio API (browser-native); `ffmpeg`/`libmp3lame` as a one-off asset build tool (not a runtime dependency)
- 007-animated-race-view: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4; existing

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
