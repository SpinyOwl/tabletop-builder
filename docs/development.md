# Development guide

Code rules, the pull request size limit and git conventions are in [CONTRIBUTING.md](../CONTRIBUTING.md). This page covers setup and the usual change recipes.

## Setup

Node 22 (`.nvmrc`) and pnpm 10 via `corepack enable`.

The repository uses the SHA-256 git object format. If git reports `mismatched algorithms`, create the local repository with `git init --object-format=sha256`, add the remote and fetch `main`.

```bash
pnpm install
pnpm dev            # web app on http://localhost:5173
pnpm test:watch     # unit tests in watch mode
pnpm check          # everything CI runs for the web job except e2e
pnpm build && pnpm e2e
pnpm e2e:webkit     # the @webkit smoke subset in WebKit (after `playwright install --with-deps webkit`)
pnpm check:pr-size  # PR size limit against origin/main
```

Desktop: install [Rust](https://rustup.rs) and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), then `pnpm desktop:dev`.

## What CI checks

CI runs on pull requests and on pushes to `main`, except when only Markdown, `docs/` or `LICENSE` change. Jobs run in parallel, so CI takes as long as its slowest job. Draft PRs skip CI: run `pnpm check` and `pnpm e2e` locally before pushing, open the PR as a draft and mark it ready for review when done; CI then runs once.

| Job       | When                                                             | Gates                                                                                                                                                                                                         |
| --------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Static    | PR and `main`                                                    | Prettier, ESLint, type check.                                                                                                                                                                                 |
| Unit      | PR and `main`                                                    | Unit tests with coverage floors (lines/functions/statements 70 %, branches 60 %).                                                                                                                             |
| E2E       | PR and `main`                                                    | Build, bundle budget (gzip: first-load JS 400 KB, on-demand JS 800 KB, CSS 40 KB, code editor 1800 KB: Monaco chunks, its CSS and language workers), Playwright e2e (Chromium cached per Playwright version). |
| PR checks | PR                                                               | At most 8 large or 16 small implementation files (`scripts/pr-size.mjs`), `pnpm audit --prod --audit-level=high`, size label by changed lines.                                                                |
| CodeQL    | PR                                                               | One job per language (`javascript-typescript`, `actions`). Any error or warning fails the job.                                                                                                                |
| Deploy    | PR and `main`, after the rest                                    | Cloudflare Pages: production on `main`, preview per PR ([deployment.md](deployment.md)).                                                                                                                      |
| Desktop   | PR touching `apps/desktop`, or by hand                           | `cargo fmt`, Clippy with warnings as errors, Tauri build without installers.                                                                                                                                  |
| WebKit    | PR touching rendering, export, `apps/desktop` or e2e, or by hand | Build, then the `@webkit` Playwright subset in WebKit (the desktop engine on macOS and Linux).                                                                                                                |

## Recipes

### Change the project schema

1. Edit the zod schema in `packages/core/src/model`.
2. Bump `CURRENT_SCHEMA_VERSION` in `project.ts`.
3. Add a migration to `MIGRATIONS` in `migrations.ts`, keyed by the version it upgrades **from**.
4. Add a test that parses a document of the old version.
5. Update [data-model.md](data-model.md) and, if files change, [file-format.md](file-format.md).

### Add a node type

1. Schema: a new member of the `NodeSchema` union in `packages/core/src/model/node.ts` (schema change, see above).
2. Factory defaults in `packages/core/src/model/factory.ts`.
3. Drawing in `packages/render-svg` (`render-nodes.ts`), with a render test.
4. Editor: insert menu or tool (`apps/web/src/editor`), inspector section (`inspector/TypeSections.tsx`).

### Change an editable value

Go through the project store: `update((draft) => { ... })`. Never mutate the project elsewhere; the store records undo history and schedules autosave. Wrap continuous gestures in `begin()` / `commit()`.

### Add UI text

Add the string to the matching file in `apps/web/src/i18n/messages` in both Russian and English (`defineMessages(ru, en)` makes a missing key a type error), then read it with `useI18n()`.

### Use a browser or OS API

Add it to the `Platform` interface in `packages/platform`, implement it for web and memory, and use it through the platform context. Do not call it from `core`, `render-svg`, `export` or components directly.

### Record a decision

Add an ADR in [adr/](adr/README.md) in the same PR that implements or changes the decision.

## Tests

- Unit tests sit next to the code as `*.test.ts(x)` and run in Vitest (jsdom for the web app).
- E2E tests are in `apps/web/e2e` (Playwright, Chromium) and run against the production build.
- Tests tagged `@webkit` in their title also run in WebKit (`pnpm e2e:webkit`): the desktop app draws with WebView2 (Chromium) on Windows but WebKit on macOS and Linux. Tag a test when it covers rendering or export: opening a project, the editor canvas, the deck preview, HTML cards (Takumi), PNG and PDF export.
- Core logic needs unit tests; user flows need e2e coverage.
