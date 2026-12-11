# CLAUDE.md

@AGENTS.md

Code rules, PR size, checks and git conventions: @CONTRIBUTING.md

The shared rules above apply in full. This file adds only what is specific to Claude Code.

## Attribution hook

The PreToolUse hook `scripts/attribution-guard.mjs` (wired in `.claude/settings.json`) blocks commits, pushes and GitHub writes (`gh api`, `gh pr|issue … create|edit|comment|review`) that break the author or attribution rule in AGENTS.md, «Git and GitHub»; it follows `cd` and `git -C`. `"attribution": false` in the same file turns off Claude Code's own trailers.

## Built-in skills in the loop

- Step 2: `/simplify`. Step 4: `/security-review`. Step 7: `/code-review medium --fix` (`high` for stacks of 5+ PRs).
- Also: `run` (see the app), `frontend-design` (UI and plan pages), `dataviz` (charts), `deep-research` (research tasks: competitors, licenses, libraries).
- Plan and report pages: the `plan-page` skill, kept in the owner's claude.ai account, not in this repository.
- Plugin `typescript-lsp` is enabled in `.claude/settings.json`; it needs `npm i -g typescript-language-server typescript` on the machine.

## Repository skills

Claude Code reads skills only from `.claude/skills`, not from `.agents/skills`. Each shared skill has a pointer there: `.claude/skills/<name>/SKILL.md` with the same `name` and `description` as `.agents/skills/<name>/SKILL.md` and a body that sends Claude to the shared file. Pointers instead of a symlink, because git on Windows checks a symlink out as a text file unless `core.symlinks` is on. Keep the two descriptions identical when either changes.
