---
name: stack-merge
description: Open, update and merge a chain of Tabletop Builder pull requests as a GitHub stack through the REST API (no gh stack, no GraphQL). Use whenever work spans more than one PR, when fixing a lower PR of a stack, and when Alex says to merge a stack.
---

# Stacks of PRs

Work bigger than one PR (size limit in CONTRIBUTING.md) goes out as a GitHub stack. `gh stack` and `gh pr` need GraphQL, which cloud sessions don't have: use `gh api` (REST) as below. Commands below spell the repository out: shell variables don't survive between tool calls.

## Open

1. Branch each PR from the one below it (`feat/a` from `main`, `feat/b` from `feat/a`, …).
2. Push and open the PRs **bottom-up** as drafts, each based on the branch below:
   `gh api repos/SpinyOwl/tabletop-builder/pulls -f title=… -f head=feat/b -f base=feat/a -F draft=true -F body=@body.md`.
3. Link them, bottom to top: `gh api repos/SpinyOwl/tabletop-builder/stacks -F 'pull_requests[]=101' -F 'pull_requests[]=102'`.
   Add a PR later on top: `gh api repos/SpinyOwl/tabletop-builder/stacks/<stack number>/add -F 'pull_requests[]=103'` (the stack **number**, not its id).
4. Each PR gets the owner as assignee and reviewer, and its own evidence (`pr-evidence` skill).

## Change a lower PR

Commit on its branch, then rebase every branch above onto the new tip, bottom-up, and push each once (`git push --force-with-lease`). Check authors after the rebase (`git log --format='%an <%ae> / %cn <%ce>'`). Don't push branches one by one while rebasing: CI runs on every push.

## Finish

1. Run the loop from AGENTS.md on the top branch (the code review on the top branch against `main`).
2. Mark **all** PRs ready: `gh api -X POST repos/SpinyOwl/tabletop-builder/pulls/<n>/ccr/ready_for_review` for each.
3. Wait for green CI on every PR. In a stack `github.base_ref` is `main`; the PR size check compares with `HEAD^1`, so each PR is measured on its own.

## Merge (only when Alex says so)

- Merge the **whole** stack at once through the **top** PR, merge-commit method:
  `gh api -X PUT repos/SpinyOwl/tabletop-builder/pulls/<top>/merge-async -f merge_method=merge`.
  Plain `pulls/<n>/merge` is refused for stacks.
- Never merge bottom PRs one by one: GitHub then rebases every PR above and CI runs again on each.
- If the PRs stay open and the merge stays «pending», `main` moved after the stack's CI: rebase the stack onto `main` (bottom-up), push, wait for green, merge again.
- Confirm: every PR in the stack is `merged: true` (`gh api repos/SpinyOwl/tabletop-builder/pulls/<n> --jq .merged`).
