# GiglingPocket Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-06-22

## Active Technologies
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js (App Router) + React, Tailwind CSS, `@serwist/next` (001-console-shell)
- 002-spectator-mode: + `pusher-js` (GigaSocket realtime), `@tanstack/react-virtual` (roster windowing); reads via public Gigaverse REST `…/api/racing`. No backend/DB; no wallet (read-only).
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router) + React 19, Tailwind CSS; existing (003-player-mode)
- N/A — no backend/DB. Wallet session lives in the wallet provider/React context; (003-player-mode)
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4 (CSS custom properties keyed on `data-theme`), `next/image` for asset loading; existing `@serwist/next` PWA shell (004-gameboy-color-skin)
- `localStorage` via existing `PreferenceStore` (`gp.prefs`); static image assets under `public/skins/gbc/` (no runtime image generation) (004-gameboy-color-skin)
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4; existing (007-animated-race-view)
- `localStorage` via existing `PreferenceStore` (reduced-motion / theme only). Static (007-animated-race-view)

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
- 007-animated-race-view: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4; existing
- 004-gameboy-color-skin: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router), React 19, Tailwind CSS 3.4 (CSS custom properties keyed on `data-theme`), `next/image` for asset loading; existing `@serwist/next` PWA shell
- 003-player-mode: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router) + React 19, Tailwind CSS; existing

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
