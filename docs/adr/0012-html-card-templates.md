# 0012. HTML/CSS templates drawn by Takumi into the SVG pipeline

- Status: Accepted
- Date: 2026-12-10

## Context

The architecture left open whether card templates are built visually or written as HTML/CSS; the visual editor with one SVG renderer ([0004](0004-single-svg-renderer.md)) was the default. Many authors already know HTML and CSS, and a flex/grid layout is faster to write than placing every box by hand. Print needs vector PDF with text as curves, the same picture on web, desktop and the CLI, and a project file from someone else must not run code.

Engines considered: Satori (HTML/CSS subset → SVG, 0.5 MB wasm), Takumi (Rust, Blink-derived block/inline/flex/grid/table layout, SVG/PNG/PDF, wasm in the browser and a native crate) and the browser itself (iframe + `foreignObject`, all CSS but raster only, different in Chromium and WebKit, needs a headless browser for the CLI). Both libraries were tried on the same card: Takumi 7 ms per card warm, Satori 50–130 ms, both write text as glyph outlines.

## Decision

- HTML is a node type, `html` (`w`, `h`, `markup`, `vars`), so an "HTML card" is a component with one full-bleed `html` node and an HTML block can also sit inside a visual card.
- Markup and shared CSS are project resources stored as plain files: `markup/<name>.html`, `styles/<name>.css` (see [file-format](../file-format.md)). A markup links a stylesheet by its file name.
- Bindings are the same `{{…}}` as in visual text, plus `data-if` (filtrex, [0010](0010-filtrex-expressions.md)) and `data-repeat` attributes.
- [Takumi](https://github.com/kane50613/takumi) draws the markup to SVG behind an `HtmlEngine` interface; the wasm module loads only when a project has HTML. The editor preview uses the same engine as print.
- User HTML never enters the DOM: it is parsed, scripts, event handlers and external URLs are removed, and only project assets and `data:` URLs load.
- The code editor is Monaco, loaded lazily.

## Consequences

- PDF stays vector and text stays as curves; the export pipeline gains an async step that draws `html` nodes before the synchronous SVG render.
- The first HTML render downloads about 2 MB (gzip) of wasm, and Monaco a few MB more; both load on demand; Monaco has its own budget in the bundle check. How-to and reference: [html-templates](../html-templates.md).
- CSS is what Takumi supports, not everything a browser does; unsupported properties are ignored silently. Problems that can be detected (removed tags and attributes, external links, missing files and stylesheets, text overflowing its box, engine errors) show in the markup preview, the inspector and after an export.
- Schema version 3 adds `markups`, `stylesheets` and the `html` node.
