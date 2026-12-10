# 0011. Layers added in variants and card edits live in node patches

- Status: Accepted
- Date: 2026-12-10

## Context

A variant (`Component.extends`) and a "this card only" edit (`Deck.overrides`) store only their differences from the base as node patches: node id → property path → value. Adding, deleting or reordering a layer there was lost, because a patch could only change properties of nodes the base already has. The [leftovers plan](https://claude.ai/artifact/EMuRN9kuQQtHVJQhe1AF3G) asked whether to keep structural edits in the same patches or in a separate list of operations.

## Decision

Keep them in the same node patches, under keys that start with `$` (property paths never do):

- `$node`: the whole added subtree; only its top-most node gets an entry.
- `$at: { parent, after }`: the group the node sits in and the sibling it follows (`null` = first). Used for added and moved nodes.
- `$deleted: true`: a base layer removed here.

`diffPatches` compares order only among the layers both trees share. `withPatches` deletes, then places nodes until nothing more fits; a node whose group or sibling is gone from the base goes to the end of its group, or of the face.

## Consequences

- Old documents stay valid: no schema version bump, `NodePatch` is still a record.
- "Reset to base" on one layer (delete its entry) also removes an added layer or undoes a move.
- An added subtree is validated with `NodeSchema` when applied; an invalid one is skipped.
- Placing by sibling id survives most base edits; a base reorder can move an added layer next to a different neighbour.
