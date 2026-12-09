# Contributing

## Code rules

Code follows Clean Code principles. ESLint enforces the measurable part (limits below); review covers the rest.

- **Names say what things are.** No abbreviations beyond common ones (`id`, `x`, `mm`). Booleans read as questions (`isIncluded`, `hasStyle`).
- **Small functions that do one thing.** One level of abstraction per function. Extract a function instead of writing a comment that explains a block.
- **Few arguments.** More than three related values → an options object.
- **No side effects hidden in names.** `getX` does not mutate; mutations go through commands in the document store.
- **No duplication.** Shared logic lives in `packages/core` (model, geometry), `packages/render-svg` (drawing) or a shared hook.
- **Pure core.** `packages/core` and `packages/export` have no DOM, React or I/O; platform specifics go behind `Platform`.
- **Comments explain why, not what.** Public functions get a one-line doc comment.
- **Errors are explicit.** Throw typed errors in the core; show readable messages in the UI. No silent `catch {}` without a comment saying why.
- **Tests with every change.** Unit tests for core logic, e2e for user flows. Coverage must not drop below the floors in `vitest.config.ts`.
- **Boy scout rule.** Leave touched code cleaner than you found it.

Limits enforced by ESLint: cyclomatic complexity ≤ 15, nesting depth ≤ 4, parameters ≤ 5, nested callbacks ≤ 4, file ≤ 400 lines, function ≤ 120 lines (blank lines and comments excluded). TypeScript runs in strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.

## Checks before deploy

## Pull request size

A pull request changes at most 5 large or 10 small implementation files (small = up to 100 lines; a large file counts as two small ones). Tests, docs, lockfiles and images are not counted. The `PR size` CI job enforces this with `scripts/check-pr-size.mjs`; run `node scripts/check-pr-size.mjs origin/main` locally before pushing.

## Checks

`pnpm check` runs the same gates as CI: Prettier, ESLint (typescript-eslint strict + stylistic), type check, unit tests with coverage floors, build and bundle size budget. CI adds e2e tests, a dependency audit, CodeQL (results checked in the job: any error or warning fails it) and Rust `fmt`/`clippy` for the desktop shell. Deploy runs only when all of them pass.

## Git

- Branches: `<type>/<short-name>` with type feat, fix, refactor, chore, docs, test.
- Small logical commits; documentation in separate commits from code.
