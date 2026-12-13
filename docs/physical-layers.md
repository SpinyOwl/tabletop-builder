# Physical layers

A template can be built from several sheets of material stacked on each other: a slider card (top sheet with a window, the slider, a backing), a dial card, or a card with depth (background, middle, foreground). Each sheet is a **layer** («Слой»). In code a layer is a `ply`, so it can't be mixed up with the element list (`LayersPanel`, «Элементы») or a print `Sheet`.

## Model

- `Template.plies: Ply[]`; empty = one implicit layer (the whole face). No schema bump: every field has a default.
- A layer is a top-level group of the face plus its `Ply` entry (`node` = the group id). The order of those groups is the stack, **bottom first**.
- `Ply`: `name`, `material` (`paper` | `board` | `foam` | `film`, which sets the default `thickness`), `thickness` (mm), `print` (`face` | `both` | `none` = unprinted spacer), optional own `shape` (default: the template's), optional `reverse` (its own back side).
- Moving parts stay parts: a part lives inside one layer, and its joint moves it. `plyIssues` warns when a part spans layers.
- The card's back (none / own / shared) stays on the template. It goes on the reverse of the **bottom printed layer** (`backPly`); a spacer at the bottom passes it up.

Core: `packages/core/src/ply/` (`stack.ts` order and lookups, `edit.ts` add / remove / move / update, `holes.ts`, `issues.ts`).

## Holes

`hole` («Вырез») is an element with a size and a shape (rect with corner radius, ellipse, hex, custom). It cuts through its **piece**: the layer group it sits on, the face of an unlayered card, or the moving-part node it is inside (a window in a dial disc turns with the disc). The render masks the piece with its holes; the editor shows each hole as a dashed frame; the cut line follows it.

Checks: a hole past the trim, a hole in the bottom layer (nothing under it).

## Editor

- «Слои» panel above «Элементы»: top of the list = top of the stack; add above the active layer, move up/down, solo, hide, delete (elements go to the layer below), 3D view. «Элементы» lists the active layer.
- New elements land on the active layer. Inactive layers are drawn at 35 % opacity; solo draws the active one alone.
- Nothing selected → the layer's properties (name, material, thickness, print, outline). «Изменить контур слоя…» edits its own outline in the Shape mode without moving the trim box.
- A selection gets a «Слой» field and «Вынести на новый слой»; `Ctrl+Alt+↑/↓` moves it a layer up or down.
- «Ползунок» and «Диск» put their moving part on a new layer under the one they are inserted on; when that layer ends up at the bottom, a «Подложка» (backing sheet of the template outline) goes under it.
- «Слои в 3D» (Layers panel, deck card viewer): CSS 3D stack, thickness exaggerated, drag or arrows to turn, «Разнос» pulls the sheets apart.

## Print

- `printPieces(set)`: a layered card prints one **piece per layer** that has a body (anything besides its separate parts), bottom first, then its separate parts. A piece is drawn alone, cut along its layer's outline with only its own holes; a spacer is cut but not drawn.
- Each piece's code «card·layer» (e.g. «12·2») is printed in the bleed under it.
- One PDF per material (`<name>-board.pdf`…), each on its own paper and margins from the print profile's «Материалы» (`PrintProfile.materials`); a single PDF when everything is paper. A material can be left out.
- The assembly sheet lists each layered card's layers bottom first with material and thickness.
- PNG and Tabletop Simulator export stay flattened: the whole stack as one picture.

See [ADR 0017](adr/0017-physical-layers.md) for why it is built this way.
