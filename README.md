# Tabletop Builder

Web app for building tabletop game assets: card decks, character cards with moving parts, boards and tokens. Runs fully in the browser; a Tauri desktop build comes from the same code.

## Layout

| Path                  | What                                                          |
| --------------------- | ------------------------------------------------------------- |
| `packages/core`       | Pure TypeScript model: units (mm), presets. No DOM, no React. |
| `packages/platform`   | `Platform` interface: storage, files, fonts, dialogs.         |
| `packages/render-svg` | Scene → SVG renderer shared by canvas, previews and export.   |
| `packages/export`     | Print imposition and export.                                  |
| `apps/web`            | React + Vite app, deployed to Cloudflare Pages.               |
| `apps/desktop`        | Tauri 2 shell around `apps/web`.                              |

## Develop

Requires Node 22+ and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm test         # unit tests (Vitest)
pnpm e2e          # browser tests (Playwright), after pnpm build
pnpm lint && pnpm typecheck && pnpm format:check
```

Desktop (needs Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)):

```bash
pnpm desktop:dev
pnpm desktop:build
```

## Deploy

Every push to `main` deploys to Cloudflare Pages; every PR gets a preview URL. See [docs/deployment.md](docs/deployment.md).
