# 0013. Moving parts: parts in the face tree, joints counted in steps

- Status: Accepted
- Date: 2026-12-10

## Context

Character cards often carry dials and sliders: a disc under the card shows one number through a window, a strip slides under a slot. The editor has to show them moving, a Play mode has to let a playtester turn them, and print has to put every part on its own sheet with holes for the pivot and a cut-line file. The schema already held `Component.parts` and `joints` (rotate, slide) and windows as `subtract` masks, but nothing used them.

## Decision

- A part is a set of nodes in the component's face tree (usually one group). Tree order puts it under or over the rest of the card, the "base". `outline` is `auto` (the part's shapes) or a node of the part; `separate: false` keeps it on the base sheet.
- A joint moves one part. Values are counted in steps: a rotate joint splits its stops (or a full turn) into `steps`, a slide joint splits its travel `from → to`. A joint without steps counts in degrees or millimetres. A dial without stops wraps around. A dial turns counter-clockwise as its value grows, so numbers laid clockwise around it show under a fixed window in order (value 3 shows "3"); a clockwise drag lowers the value.
- A joint's `start` is a number or a template (`{{Health}}`) read from the card's row, so each row starts at its own value.
- A rotate joint has a `fastener`: `brad` (3 mm hole), `grommet` (5 mm) or `none` (centre mark only); `hole` overrides the diameter.
- Pure functions in `packages/core/src/mechanics` give a part's pose for a value, snap, clamp, the value after a drag, the start value and the problems (`mechanicsIssues`). The renderer, the editor, Play mode and export all use them.
- Play positions are view state kept in the browser per card, not part of the project.

## Consequences

- No schema version bump: every new field has a default.
- Rendering gains modes (assembled, base, one part); export gains part items, cut lines and an assembly sheet in later PRs.
- Window checks use node bounds with ancestor offsets only, which is enough for the usual flat face tree.
