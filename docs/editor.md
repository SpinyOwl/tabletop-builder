# Canvas editor

Route: `/p/:projectId/c/:componentId`. Layers on the left, canvas in the centre, inspector on the right.

## Rendering

`packages/render-svg` turns a component side into a framework-free SVG tree (`SvgEl`). The canvas maps it to React (`toReact`), export serialises it to a string (`toSvgString`). One renderer for screen and print.

- Units: millimetres; the origin is the trim corner, bleed is negative space around it.
- Text: rich-text runs are laid out in TS (wrap, align, auto-fit by shrinking, inline icons, styled keywords). The web app measures glyphs with a 2D canvas; Node uses an approximate measurer.
- Masks: `alpha` shows a node only inside a sibling shape, `subtract` cuts the shape out (windows).
- Effects: SVG filters (shadow, glow, blur).
- Export flags: `target` (editor, print, digital) and `variant` (full, lowInk, bw) decide which nodes are drawn; guides appear only in the editor.

## Editing

All changes go through the document store (`apps/web/src/state/projectStore.ts`): immer patches, undo/redo, one undo step per drag or per focused field, autosave. Selection, tool and zoom live in a separate UI store and never reach the document.

## Shortcuts

| Keys                    | Action                                        |
| ----------------------- | --------------------------------------------- |
| V R E T I H             | Select, rectangle, ellipse, text, image, hand |
| Ctrl+Z / Ctrl+Shift+Z   | Undo / redo                                   |
| Ctrl+D                  | Duplicate with numbering ("Slot 2")           |
| Ctrl+G                  | Group                                         |
| Ctrl+A                  | Select all                                    |
| Delete                  | Delete                                        |
| Arrows, Shift+Arrows    | Nudge by the snap step, by 5 mm               |
| Ctrl+wheel, Ctrl+0      | Zoom at cursor, fit                           |
| Space+drag, middle drag | Pan                                           |
| Alt while dragging      | Ignore snapping                               |
| Double-click            | Select a nested layer                         |
