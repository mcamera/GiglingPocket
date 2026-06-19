# GiglingPocket Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-06-18

## Active Technologies
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js (App Router) + React, Tailwind CSS, `@serwist/next` (001-console-shell)
- 002-spectator-mode: + `pusher-js` (GigaSocket realtime), `@tanstack/react-virtual` (roster windowing); reads via public Gigaverse REST `…/api/racing`. No backend/DB; no wallet (read-only).
- TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router) + React 19, Tailwind CSS; existing (003-player-mode)
- N/A — no backend/DB. Wallet session lives in the wallet provider/React context; (003-player-mode)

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
- 003-player-mode: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js 16 (App Router) + React 19, Tailwind CSS; existing
- 002-spectator-mode: Added read-only Gigaverse REST + Pusher (GigaSocket) boundaries under `src/lib/racing`; spectator screens; `pusher-js` + `@tanstack/react-virtual`.
- 001-console-shell: Added TypeScript 5.x on Node.js LTS (≥ 20) + Next.js (App Router) + React, Tailwind CSS, `@serwist/next`

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
