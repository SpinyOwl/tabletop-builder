# Tabletop Builder

Web app for building tabletop game assets: card decks, character cards with moving parts, boards and tokens.

## Layout

| Path                  | What                                                          |
| --------------------- | ------------------------------------------------------------- |
| `packages/core`       | Pure TypeScript model: units (mm), presets. No DOM, no React. |
| `packages/platform`   | `Platform` interface: storage, files, fonts, dialogs.         |
| `packages/render-svg` | Scene → SVG renderer shared by canvas, previews and export.   |
| `packages/export`     | Print imposition and export.                                  |
| `apps/web`            | React + Vite app, deployed to Cloudflare Pages.               |
| `apps/desktop`        | Tauri 2 desktop shell around the web build.                   |

## Develop

Requires Node 22+ and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm check        # format, lint, types, tests, build, bundle budget
pnpm e2e          # browser tests (Playwright), after pnpm build
pnpm check:pr-size
```

Desktop app: install [Rust](https://rustup.rs) and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), then `pnpm desktop:dev` or `pnpm desktop:build`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for code rules and the pull request size limit, and [docs/](docs/README.md) for architecture, data model, file format and decision records.

## Desktop app

Installers for Windows (`.msi`, `-setup.exe`), macOS (universal `.dmg`) and Linux (`.AppImage`, `.deb`) are on the [Releases](https://github.com/SpinyOwl/tabletop-builder/releases) page. They are not code-signed yet:

- **Windows**: SmartScreen shows «Windows protected your PC» → **More info** → **Run anyway**.
- **macOS**: Gatekeeper refuses the first start → right-click the app → **Open**, or **System Settings → Privacy & Security → Open Anyway**.

## Deploy

Every push to `main` deploys to Cloudflare Pages; every PR gets a preview URL. A `v*` tag builds the desktop installers into a draft GitHub Release. See [docs/deployment.md](docs/deployment.md).

## License

Copyright (c) 2026 SpinyOwl. Licensed under the [Fair Core License 1.0 with MIT future license](LICENSE) (FCL-1.0-MIT, [fcl.dev](https://fcl.dev)):

- You may read, build, change and use the code for any purpose except a **competing use** — offering it, or something substantially similar, to others as a commercial product or service.
- Features protected by a license key may not be unlocked or removed by changing the code.
- Two years after each version is released, that version is also available under the MIT license.

Contributions are accepted under the [contributor terms](CONTRIBUTING.md#contributor-terms). Third-party packages keep their own licenses.

### Your work is yours

Projects, cards, boards and exported files you create with Tabletop Builder belong to you. The app's license does not apply to them; you may use, publish and sell them as you like. Fonts bundled with the app (Noto, SIL Open Font License) may be embedded in your exported PDFs.

The content of the demo project (texts and pictures built by `createDemoProject`) is dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
