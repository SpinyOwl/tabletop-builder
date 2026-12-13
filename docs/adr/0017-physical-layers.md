# 0017. Physical layers: top-level face groups, holes per piece, a PDF per material

- Status: Accepted
- Date: 2026-12-13

## Context

Cards with moving parts and depth cards are made of several sheets glued on each other: a top sheet with windows, the slider or dial under it, a backing that carries the back. Until now everything sat on one face; windows were subtract masks that only changed the drawing; moving parts printed apart but nothing said which sheet they belong to or what material it is cut from. People want each sheet on its own material (paper, board, film) and printed separately.

## Decision

- A layer (`ply`) is a top-level group of the face plus an entry in `Template.plies`; the order of those groups is the stack, bottom first. One tree keeps selection, undo, patches and the renderer as they are; an empty list means one implicit layer, so plain cards don't change.
- Parts stay a separate concept (owner's choice): a part lives inside a layer; its joint moves it. Several moving pieces can share a depth.
- A new `hole` element cuts through its piece (layer, unlayered face or part node) in the drawing and the cut line. Masks stay for visual effects.
- The back stays on the template and goes on the reverse of the bottom printed layer; other layers may print a reverse of their own.
- Print lays each layer out as its own piece, coded «card·layer», and writes one PDF per material with its own paper and margins. Digital exports stay flattened.
- Interactions create their layers (slider / dial layer under the insert layer, a backing when it lands at the bottom).

## Consequences

- No schema bump: `plies` defaults to `[]`, `hole` is a new node type.
- Code that walks the face must look inside layer groups (top-level children are layers on a layered card).
- The editor treats layer groups as frames: they are never picked, moved or snapped to.
- Subtract-mask windows are still read (drawing, cut line, assembly sheet) for old files; presets now make holes.
- Play shows the flat card; moving layers in 3D during play is not done.
