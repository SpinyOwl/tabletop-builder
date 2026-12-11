# Contributing

## Contributor terms

Tabletop Builder is licensed under the [Fair Core License 1.0 with MIT future license](LICENSE) (FCL-1.0-MIT) and is owned by SpinyOwl. By opening a pull request and ticking «I agree to the contributor terms» in its description, you agree that:

1. **Ownership.** You assign to SpinyOwl all copyright and other rights in your contribution (code, text, images, any other material). Where the law does not allow such an assignment, you grant SpinyOwl an exclusive, perpetual, irrevocable, worldwide, royalty-free license to use, change, sublicense, relicense, sell and otherwise exploit the contribution in any way, and you waive or agree not to assert any moral rights to the extent the law allows.
2. **Your right to give it.** The contribution is your own work, or you have the right to submit it under these terms, and it does not knowingly include material under a license that conflicts with them.
3. **No obligations.** SpinyOwl may use the contribution or not, and owes you no payment or credit. The contribution comes without warranty.
4. **License for you.** You may use your contribution under the same license as the rest of the project.

The `Contributor terms` CI check fails until the checkbox is ticked; the repository owner and members are exempt.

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

A pull request changes at most 8 large or 16 small implementation files (small = up to 100 lines; a large file counts as two small ones, so 5 large + 6 small also fits). Only source files count (`.ts`, `.tsx`, `.js`, `.mjs`, `.css`, `.rs`, `.html`); tests, docs, configs, lockfiles and images do not. The `PR checks` CI job enforces it; run `pnpm check:pr-size` before pushing. The same job runs [PR Size Labeler](https://github.com/marketplace/actions/pull-request-size-labeler), adds an informational `size/xs`…`size/xl` label by changed lines (lockfiles ignored); it never fails the build.

## Checks

`pnpm check` runs the same gates as CI: Prettier, ESLint (typescript-eslint strict + stylistic), type check and unit tests. CI adds build, e2e, bundle budget, the PR size check, a dependency audit, CodeQL (results checked in the job: any error or warning fails it) and deploy; the desktop job runs only when `apps/desktop` changes. See [docs/development.md](docs/development.md#what-ci-checks) for when each job runs.

## Dependency licenses

`pnpm build` writes `third-party-licenses.json`, `THIRD-PARTY-NOTICES.txt` and `LICENSE.txt` into `apps/web/dist`; the desktop build adds the Rust crates (`pnpm -w licenses:desktop`). The build fails when a dependency's license is not in the allowlist in `scripts/licenses/policy.mjs` (permissive licenses, MPL-2.0 and OFL-1.1). Adding a license to the allowlist needs the owner's approval.

## Git

- Branches: `<type>/<short-name>` with type feat, fix, refactor, chore, docs, test.
- Small logical commits; documentation in separate commits from code.

## Pull request chains

Work bigger than one PR goes out as a [GitHub stack](https://docs.github.com/en/pull-requests/get-started/about-stacked-prs): each PR targets the branch below it, and the stack links them.

- Run `pnpm check` and `pnpm e2e` locally before each push. Open PRs as drafts (CI skips drafts) and mark them ready for review when the stack is done.
- Create: open the PRs bottom-up (each based on the branch below), then link them with `POST /repos/{owner}/{repo}/stacks` and the PR numbers from bottom to top (`gh stack link <pr>...` where the GitHub CLI's GraphQL works).
- Change a lower PR: commit on its branch, then rebase every branch above onto it, bottom-up, and push each once.
- Merge the whole stack at once by merging the top PR, merge commit method (`PUT /repos/{owner}/{repo}/pulls/{top}/merge-async` with `merge_method=merge`, or `gh stack merge <top-pr>`). Merging only the bottom PR makes GitHub rebase every PR above it, and each rebase runs CI again.
- Step by step for AI agents: [.agents/skills/stack-merge](.agents/skills/stack-merge/SKILL.md).
