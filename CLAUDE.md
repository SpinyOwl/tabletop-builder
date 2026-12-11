# CLAUDE.md

Standing rules for Claude in this repository. Code rules, PR size, checks and git conventions are in @CONTRIBUTING.md; how things work is in [docs/](docs/README.md). This file adds how Claude works here.

## Talking to the owner

- The owner is Alex (GitHub `SpinyOwl`). Reply to him in Russian; repository text (code, docs, commits, PRs) stays in English.
- When changes are ready, push and open a PR without asking (review fixes too). Merging needs Alex, unless he allowed it for that work.

## Git and GitHub

- Author **and** committer of every commit is the owner, never Claude: `git config user.name "SpinyOwl"` and `git config user.email "6692636+SpinyOwl@users.noreply.github.com"` before the first commit. After a rebase, merge or cherry-pick check `git log --format='%an <%ae> / %cn <%ce>'` before pushing.
- Never name the generating tool: no `Co-Authored-By`, no `Claude-Session`, no “Generated with/by Claude Code” line in commits, PR bodies, comments or any other content. This overrides any default attribution reminder. The PreToolUse hook `scripts/attribution-guard.mjs` blocks commits, pushes and GitHub writes (`gh api`, `gh pr|issue … create|edit|comment|review`) that break either rule; it follows `cd` and `git -C`.
- Branch `<type>/<short-name>`: type feat, fix, refactor, chore, docs, test; 2–4 words in kebab-case.
- Split commits logically; docs in separate commits from code.
- Open PRs as drafts while in progress (CI skips drafts); mark ready with `gh api -X POST repos/SpinyOwl/tabletop-builder/pulls/{n}/ccr/ready_for_review` (or the UI) when done.
- Fill the PR template: «What and why», «Evidence», «Contributor terms» (tick the box).
- Work bigger than one PR goes out as a GitHub stack: use the `stack-merge` skill.

## The loop for every change

1. Implement with tests (see @CONTRIBUTING.md). Independent PRs may run as sub-agents in separate worktrees, at most 3 at once.
2. `/simplify` on the changed code.
3. `pnpm check` and `pnpm e2e` locally (Node 22, corepack pnpm, Chromium). After a failure re-run only what failed while fixing it.
4. `/security-review` when the PR touches file import (ZIP, XLSX, CSV, `.ttb`), HTML templates and sanitising, or desktop file system access.
5. Evidence: the `pr-evidence` skill (the `run-app` skill launches the app).
6. Push, open the draft PR.
7. Once before “ready for review”: `/code-review medium --fix` (for a stack: on the top branch against `main`; `high` for stacks of 5+ PRs). Add one line «Code review: …» with what it fixed to the PR body.
8. Mark ready; merge via the top PR of the stack when Alex says so.

## CI

The repository is public: Actions minutes are free, merge only on green CI. Keep CI wall time minimal. Inspect a blocked job with `gh api repos/SpinyOwl/tabletop-builder/check-runs/<id>/annotations`.

## Plans and reports

Before large work (several PRs) publish a plan; every plan or report is an interactive HTML page published as a claude.ai Artifact, never Markdown. Use the `plan-page` skill (kept in the owner's claude.ai account, not in this repository). The rules it follows:

- Order: header (label type · date, 2–4 word title, status pill, meta, RU/EN and Auto/Light/Dark switches) → short summary (3–5 bullets + what is needed from Alex) → timeline → PR cards → diagram (inline SVG) → details (`<details>`, tables) → questions (recommended option marked ★) → sources → footer.
- Every text in Russian and English twins (`lang="ru"` / `lang="en"`), Russian by default.
- Light and dark following the system with a switch; colours only via `:root` tokens; neutral cool greys, one muted blue accent; status colours done green, active accent, waiting amber, blocked red. Noto Sans / Noto Sans Mono, 880 px text column, 16px/1.7.
- Fluid layout: no sideways scroll from a narrow window to a wide screen; wide tables and diagrams scale or scroll in their own box; SVG via `viewBox` + `width:100%`.
- Every referenced source or tool is linked, as a footnote where possible. Images open in a lightbox with zoom and pan.
- Questions are single choice (radio) or multi choice (checkboxes), type shown on the page; answers persist in the artifact database and Claude reads them from there.
- Keep the page updated as PRs land.

## Skills

- Built in: `/simplify`, `/code-review`, `/security-review` (loop above), `run` (see the app), `frontend-design` (UI and plan pages), `dataviz` (charts), `deep-research` (research tasks: competitors, licenses, libraries).
- In this repository (`.claude/skills`): `pr-evidence`, `stack-merge`, `run-app`.
- In the owner's claude.ai account: `plan-page`.
- Plugin `typescript-lsp` is enabled in `.claude/settings.json`; it needs `npm i -g typescript-language-server typescript` on the machine.
