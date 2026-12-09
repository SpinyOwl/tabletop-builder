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
- **Tests with every change.** Unit tests for core logic, e2e for user flows.
- **Boy scout rule.** Leave touched code cleaner than you found it.

Limits enforced by ESLint: cyclomatic complexity ≤ 15, nesting depth ≤ 4, parameters ≤ 5, nested callbacks ≤ 4, file ≤ 400 lines, function ≤ 120 lines (blank lines and comments excluded). TypeScript runs in strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.

## Pull request size

A pull request changes at most 8 large or 15 small implementation files (small = up to 100 lines; mixes count in proportion, a small file uses 1/15 of the budget and a large one 1/8, so 4 large + 7 small also fits). Only source files count (`.ts`, `.tsx`, `.js`, `.mjs`, `.css`, `.rs`, `.html`); tests, docs, configs, lockfiles and images do not. The `PR size` CI job enforces it; run `pnpm check:pr-size` before pushing. A second job, [PR Size Labeler](https://github.com/marketplace/actions/pull-request-size-labeler), adds an informational `size/xs`…`size/xl` label by changed lines (lockfiles ignored); it never fails the build.

## Checks

`pnpm check` runs the same gates as CI: Prettier, ESLint (typescript-eslint strict + stylistic), type check and unit tests. CI adds the PR size check, a dependency audit and CodeQL (results checked in the job: any error or warning fails it). Later stages add build, e2e, bundle budget, desktop and deploy jobs.

## Git

- Branches: `<type>/<short-name>` with type feat, fix, refactor, chore, docs, test.
- Small logical commits; documentation in separate commits from code.
