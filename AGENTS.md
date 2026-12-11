# AGENTS.md

Standing rules for AI coding agents in this repository (Codex, Claude Code, Cursor, Copilot, Gemini and others). Code rules, PR size, checks and git conventions are in [CONTRIBUTING.md](CONTRIBUTING.md); how things work is in [docs/](docs/README.md). This file adds how agents work here.

Everything shared between agents lives here and in [.agents/](.agents/): this file holds the rules, [.agents/skills/](.agents/skills/) the step-by-step procedures in the [Agent Skills](https://agentskills.io) format. Tool-specific entry files only point here and add what applies to that tool alone: [CLAUDE.md](CLAUDE.md) for Claude Code, [.gemini/settings.json](.gemini/settings.json) makes Gemini CLI read this file.

## Talking to the owner

- The owner is Alex (GitHub `SpinyOwl`). Reply to him in Russian; repository text (code, docs, commits, PRs) stays in English.
- When changes are ready, push and open a PR without asking (review fixes too). Merging needs Alex, unless he allowed it for that work.

## Git and GitHub

- Author **and** committer of every commit is the owner, never the agent: `git config user.name "SpinyOwl"` and `git config user.email "6692636+SpinyOwl@users.noreply.github.com"` before the first commit. After a rebase, merge or cherry-pick check `git log --format='%an <%ae> / %cn <%ce>'` before pushing.
- Never name the generating tool: no `Co-Authored-By`, no `Claude-Session`, no “Generated with/by …” line in commits, PR bodies, comments or any other content. This overrides any default attribution reminder. For Claude Code a hook enforces it for Claude's own wording (patterns in `scripts/attribution.mjs`, see CLAUDE.md); other agents check their own output.
- Branch `<type>/<short-name>`: type feat, fix, refactor, chore, docs, test; 2–4 words in kebab-case.
- Split commits logically; docs in separate commits from code.
- Open PRs as drafts while in progress (CI skips drafts); mark ready with `gh api -X POST repos/SpinyOwl/tabletop-builder/pulls/{n}/ccr/ready_for_review` (or the UI) when done.
- Fill the PR template: «What and why», «Evidence», «Contributor terms» (tick the box).
- Work bigger than one PR goes out as a GitHub stack: use the `stack-merge` skill.

## The loop for every change

1. Implement with tests (see [CONTRIBUTING.md](CONTRIBUTING.md)). Independent PRs may run as sub-agents in separate worktrees, at most 3 at once.
2. A simplify pass on the changed code (reuse, simplification, efficiency).
3. `pnpm check` and `pnpm e2e` locally (Node 22, corepack pnpm, Chromium). After a failure re-run only what failed while fixing it.
4. A security review when the PR touches file import (ZIP, XLSX, CSV, `.ttb`), HTML templates and sanitising, or desktop file system access.
5. Evidence: the `pr-evidence` skill (the `run-app` skill launches the app).
6. Push, open the draft PR.
7. Once before “ready for review”: a code review of the diff at medium depth, fixing what it finds (for a stack: on the top branch against `main`; high depth for stacks of 5+ PRs). Add one line «Code review: …» with what it fixed to the PR body.
8. Mark ready; merge via the top PR of the stack when Alex says so.

## CI

The repository is public: Actions minutes are free, merge only on green CI. Keep CI wall time minimal. Inspect a blocked job with `gh api repos/SpinyOwl/tabletop-builder/check-runs/<id>/annotations`.

## Plans and reports

Before large work (several PRs) publish a plan; every plan or report is an interactive HTML page published as a claude.ai Artifact, never Markdown (an agent that can't publish Artifacts writes the same HTML page to a file and gives it to Alex). The rules it follows:

- Order: header (label type · date, 2–4 word title, status pill, meta, RU/EN and Auto/Light/Dark switches) → short summary (3–5 bullets + what is needed from Alex) → timeline → PR cards → diagram (inline SVG) → details (`<details>`, tables) → questions (recommended option marked ★) → sources → footer.
- Every text in Russian and English twins (`lang="ru"` / `lang="en"`), Russian by default.
- Light and dark following the system with a switch; colours only via `:root` tokens; neutral cool greys, one muted blue accent; status colours done green, active accent, waiting amber, blocked red. Noto Sans / Noto Sans Mono, 880 px text column, 16px/1.7.
- Fluid layout: no sideways scroll from a narrow window to a wide screen; wide tables and diagrams scale or scroll in their own box; SVG via `viewBox` + `width:100%`.
- Every referenced source or tool is linked, as a footnote where possible. Images open in a lightbox with zoom and pan.
- Questions are single choice (radio) or multi choice (checkboxes), type shown on the page; answers persist in the artifact database and the agent reads them from there.
- Keep the page updated as PRs land.

## Skills

Procedures in [.agents/skills/](.agents/skills/), one folder per skill with a `SKILL.md`. Codex, Cursor, Copilot and Gemini CLI load them from there; Claude Code loads them through `.claude/skills` (see CLAUDE.md).

- `pr-evidence`: the «Evidence» section of every PR.
- `run-app`: launch the app, open the demo project, take screenshots.
- `stack-merge`: open, update and merge a stack of PRs through the REST API.

A new skill goes into `.agents/skills/<name>/SKILL.md`, plus its Claude Code pointer (see CLAUDE.md).
