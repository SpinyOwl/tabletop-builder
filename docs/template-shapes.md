# Template shapes

A template is cut along its shape. The shape is a preset (`rect` with the template's corner `radius`, `ellipse`, `hex` pointy or flat) or `custom`: contours of editable points. Every outline the app draws comes from one function, `outlinePath(template, offset)` in `core/outline.ts`: the cut line (offset 0), the bleed (`+bleed`) and the safe area (`-safe`).

## The custom shape

`CustomShape` in `core/model/shape.ts`:

- `contours`: closed loops of points. A point has `x`, `y` in mm from the trim corner, optional Bézier handles `in` and `out`, a `type` (`corner`, `smooth` = handles on one line, `symmetric` = also the same length) and a corner `radius` (corners only; `shape/fillet.ts` rounds them with circular arcs).
- `mirror`: `none`, `x` (left to right), `y` (top to bottom) or `xy`. With a mirror each contour is a chain from axis to axis; `shape/mirror.ts` closes it with its reflection. The axes go through the trim box centre.
- The SVG path is derived (`customShapePath`), never stored. Several contours are filled non-zero, so overlapping contours unite.
- The trim box is the shape's bounds: every edit ends with `fitTemplateToShape`, which moves the outline to the corner, sizes the box and moves the face and back art with it. Width and height in Properties scale the shape (`resizeTemplate`).

Schema 10 turned the old `path` shape (`d` only) into contours.

## Offsets

`core/path`: `parsePath` reads SVG path data (arcs become cubics), `flattenSubpath` turns curves into polygons within 0.01 mm, `offsetPath` offsets with [Clipper2](https://github.com/ErikSom/Clipper2-ts) (`clipper2-ts`): a non-zero union first, then miter joins with limit 2 for the bleed and round joins for the safe area. Results are cached (64 entries). An outline that vanishes (a safe area wider than the shape) gives `""`.

## The Shape mode

The «Форма» button next to Лицо / Рубашка / Обе opens the template's own editor (`apps/web/src/editor/shape`):

| Tool                        | Key     | Does                                                                                                                                |
| --------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Points                      | V       | Select (Shift adds), drag points and handles; Alt turns snapping off. Properties: X, Y, type, corner radius.                        |
| Pen                         | P       | Clicks add points, a drag pulls symmetric handles, a click on the outline inserts a point, Esc or the first point ends the contour. |
| Rectangle, Ellipse, Polygon | R, E, Y | Drag a new contour (Shift: equal sides). The polygon's sides are set in the tool bar.                                               |
| Hand                        | H       | Pan (Space too).                                                                                                                    |
| Combine                     | —       | Unite, subtract from the first, intersect, exclude the contours of the picked points (paper.js, loaded on first use).               |
| Delete                      | Delete  | Removes the picked points; a contour left with one point goes.                                                                      |

Properties also hold the mirror (turning it on keeps the left/top part of every contour; refused when a contour doesn't cross the axis), several corners' radius at once, «Взять форму» (preset, copy from another template, SVG file) and «Проверка». In the normal editor, «Сделать формой шаблона» turns one selected rectangle, ellipse or path into the shape, and template Properties have «Изменить форму…».

The face is drawn faded under the outline (eye button). Everything is one undo step per action.

## Checks

`shapeIssues` (`core/shape/checks.ts`) feeds the Problems panel and the mode's «Проверка»: a contour without area, a contour crossing itself, a corner radius over half a side, a safe area that vanishes, and an outline that isn't left-right symmetric on a template with a back.

**Planned**: mirroring an asymmetric outline for the back in duplex printing; until then the last check warns about it.

## SVG import

`svgToShape` reads `path`, `rect`, `circle`, `ellipse` and `polygon` elements of a file up to 2 MB, parsed with `DOMParser` as `image/svg+xml` (nothing runs or is inserted into the page). Element transforms are ignored. The shapes are scaled into the template's current size.
