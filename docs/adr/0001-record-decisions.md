# 0001. Record architecture decisions as ADRs

- Status: Accepted
- Date: 2026-12-09

## Context

Decisions were made in discussions and planning pages outside the repository. A contributor reading the code could not see why it is shaped this way, and planning pages change or disappear.

## Decision

Keep accepted decisions as short markdown ADRs in `docs/adr`, numbered in order. Plans, reviews and open questions stay outside the repository until decided.

## Consequences

- A PR that implements or changes a key decision adds or supersedes an ADR.
- ADR dates before this one record when the decision was taken, not when the file was written.
