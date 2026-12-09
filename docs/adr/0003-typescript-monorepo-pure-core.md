# 0003. TypeScript monorepo with a pure core and zod schemas

- Status: Accepted
- Date: 2026-12-09

## Context

The same model is used by the editor, the renderer, export, the desktop app and a future CLI. Documents come from storage, files and other people, so they must be validated and upgraded.

## Decision

- pnpm workspace: `packages/core`, `platform`, `render-svg`, `export`; `apps/web` (React + Vite), `apps/desktop` (Tauri).
- `packages/core` is pure TypeScript: no DOM, React or I/O.
- zod schemas in `packages/core/src/model` are the single source of truth; types are inferred from them.
- Every document carries `schemaVersion`; `parseProject` migrates step by step, then validates. A newer version throws `ProjectVersionError`.
- Lengths in the model are millimetres.

## Consequences

- Any schema change bumps the version and adds a migration with a test of an old document.
- Core logic runs in Node (CLI, tests) as well as in the browser.
