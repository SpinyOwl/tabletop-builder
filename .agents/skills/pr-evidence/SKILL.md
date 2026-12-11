---
name: pr-evidence
description: Add the required «Evidence» section to a Tabletop Builder pull request — before/after screenshots of the same steps on the base build and this branch, stored on the docs/pr-evidence branch — or test output for non-UI changes. Use for every PR before it is marked ready.
---

# PR evidence

Every PR body has an «Evidence» section: what changed, shown, plus which tests cover it.

## UI changes: before and after

1. **Pick «before».** `main`, or for a PR in a stack the branch of the PR below it.
2. **Build both.** This branch in the repo; «before» in a worktree:
   `git worktree add /tmp/before <before-ref> && cd /tmp/before && pnpm install --frozen-lockfile && pnpm build`.
3. **Serve both** (see the `run-app` skill): this branch on 4173 (`pnpm preview`), «before» on 4174 (`pnpm --filter @ttb/web exec vite preview --port 4174 --strictPort`).
4. **Shoot the same steps on both.** One Playwright script with a `shoot(baseUrl, suffix)` function, run for `4174 → before` and `4173 → after`. Same viewport, locale, demo project, clicks. Name files `<screen>[-<width>]-before.jpg` / `-after.jpg`, JPEG quality 85. Show the changed thing (open the menu, hover, press the key), not just the screen.
5. **Open the PR first** as a draft (the folder needs its number).
6. **Store the images** on the orphan branch `docs/pr-evidence`, folder `pr-<n>/`:
   ```sh
   git fetch origin docs/pr-evidence
   git worktree add /tmp/evidence FETCH_HEAD
   mkdir -p /tmp/evidence/pr-<n> && cp /tmp/shots/*.jpg /tmp/evidence/pr-<n>/
   cd /tmp/evidence && git add pr-<n> && git commit -m "evidence: pr-<n>"
   git push origin HEAD:docs/pr-evidence   # on rejection: fetch, rebase onto FETCH_HEAD, push again
   ```
   The commit follows the same author rule as any other (owner only, no tool trailers).
7. **Write the section** into the PR body (`gh api -X PATCH repos/SpinyOwl/tabletop-builder/pulls/<n> -F body=@body.md`; keep the rest of the body):

   ```md
   ## Evidence

   Before = main build (or #<below>), after = this branch, demo, 1440 px; <what was pressed>.

   |      | Before                                                                                                   | After                                                                                                   |
   | ---- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
   | Deck | ![](https://raw.githubusercontent.com/SpinyOwl/tabletop-builder/docs/pr-evidence/pr-<n>/deck-before.jpg) | ![](https://raw.githubusercontent.com/SpinyOwl/tabletop-builder/docs/pr-evidence/pr-<n>/deck-after.jpg) |

   Tests: `<unit test files and what they cover>`; `e2e/<spec>` «<test name>». `pnpm check` (<n> unit) and `pnpm e2e` (<n>) green locally.
   ```

8. **Look at every image** before linking it: the change must be visible, no tour overlay, no error toast.

## Non-UI changes

No screenshots. Give sample output instead: a test run excerpt, a CLI or script output, a generated file snippet, a bundle size line. Docs-only PRs: say which docs changed.

## Clean up

`git worktree remove /tmp/before && git worktree remove /tmp/evidence` (one path per call), and stop both servers.
