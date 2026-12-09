# 0009. Small pull requests enforced in CI

- Status: Accepted
- Date: 2026-12-09 (limits raised from 5 large / 10 small to 8 / 16 the same day)

## Context

Large pull requests are hard to review and hide mistakes. Big features still need to land step by step.

## Decision

A pull request changes at most 8 large or 16 small implementation files (small ≤ 100 lines; a large file counts as two small ones). Only source files count; tests, docs, configs, lockfiles and images do not. The `PR size` CI job enforces it (`scripts/pr-size.mjs`). Bigger work becomes a chain of small PRs.

## Consequences

- Features are planned as a sequence of PRs that each keep CI green.
- Details and the informational size label: [CONTRIBUTING.md](../../CONTRIBUTING.md).
