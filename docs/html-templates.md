# HTML/CSS card templates

A card can be written as HTML and CSS instead of being built on the canvas. Both kinds of template share the same data, decks, print profiles and exports; the decision is in [ADR 0012](adr/0012-html-card-templates.md).

## Start

- **New project → «HTML-шаблоны»**: a spell deck (table + markup + shared stylesheet), a character card filled from project variables and a deck of round tokens. A good place to copy from.
- **Project tree → «Добавить» → «HTML-карта»**: a markup with a starter template and a 63 × 88 mm card drawn by it.
- **«Разметка HTML» / «Стили CSS»**: an empty markup or stylesheet.
- **Canvas → «Вставить» → «HTML-блок»**: an HTML block inside a visual card. Pick its markup in the inspector.

## Where things live

| What       | Project folder                                         | Tab      |
| ---------- | ------------------------------------------------------ | -------- |
| Markup     | `markup/<name>.html`                                   | `m/<id>` |
| Stylesheet | `styles/<name>.css`                                    | `s/<id>` |
| Block      | `html` node in a component: `w`, `h`, `markup`, `vars` | canvas   |

An HTML card is a component whose face is one `html` node over the whole card including bleed. The node passes CSS variables to the markup; HTML cards get `--bleed` and `--safe`, so `padding: calc(var(--bleed) + var(--safe))` keeps text inside the safe area. Add your own in the inspector (`--accent: #c0392b`) and use them as `var(--accent)`.

A markup links a shared stylesheet by its file name:

```html
<link rel="stylesheet" href="styles/base.css" />
```

Renaming the stylesheet in the app updates the links.

## Bindings

The same fields as visual text, filled per card from the deck row:

| Write                                                               | Gets                                                                  |
| ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `{{Name}}`                                                          | The row's column, else the project variable of that name.             |
| `{{row.Name}}`, `{{project.name}}`                                  | Only the row / only the project variable.                             |
| `{{$index}}`, `{{$copy}}`, `{{$total}}`, `{{$date}}`, `{{$locale}}` | Card number, copy number, deck size, date, language.                  |
| `{{t:key}}`                                                         | The translation of `key`.                                             |
| `{{keyword:Haste}}`                                                 | The keyword in its style.                                             |
| `:fire:`                                                            | A project icon (image) or a built-in icon (drawn in the text colour). |

Values are escaped, so a cell can't inject HTML; rich text in a cell (`**bold**`, `:icon:`, `{{keyword:X}}`) still works. Fields work in text and in attributes, e.g. `class="band {{School}}"` or `style="color: {{Color}}"` (values in CSS are made safe).

Two attributes add logic ([expressions](adr/0010-filtrex-expressions.md)):

- `data-if="Count > 1"` keeps the element only when the expression is true.
- `data-repeat="Cost"` repeats the element that many times (at most 200); inside it `{{$i}}` is 1, 2, 3…

```html
<div class="pips"><span class="pip" data-repeat="Cost"></span></div>
<span data-if="Count > 1">×{{Count}}</span>
```

Without a deck row (e.g. a markup no deck uses) `data-if` keeps the element and fields stay as written.

## Editing and preview

- The code tab uses Monaco (loaded on first open). Typing `{{` offers columns, variables and system fields; `{{keyword:` keywords; `:` in text icons; `var(` in CSS the blocks' variables.
- The markup tab shows the first card drawn by the markup, filled from the deck row chosen in the preview bar (deck, ← →, language), with the trim (solid) and safe area (dashed). It redraws 150 ms after you stop typing.
- A click on an element in the markup preview selects its opening tag in the editor. The engine's layout of the drawn block (boxes and text lines) is matched with the markup prepared again with `data-src-pos` source offsets on its elements; a click on text gives the tag around it, a click beside text the tag that holds all of a box's text. The offsets are added only for this lookup, never to what is drawn or exported.
- Canvas, deck pages and thumbnails draw HTML blocks with the same engine as print.

## Limits

- Layout and drawing are [Takumi](https://github.com/kane50613/takumi): block, inline, flex, grid, tables, borders, radius, gradients, shadows, images. CSS it doesn't support is ignored without a warning; check the preview.
- Sizes are exact to about 0.07 mm (the engine lays out at 4× and the result is scaled back).
- Fonts: the bundled Noto Sans, Noto Serif and Noto Sans Mono (Latin and Cyrillic, regular and bold, upright and italic) and the project's uploaded fonts, by family name.
- The first HTML render downloads the engine (about 2 MB gzip).

## Problems

The markup preview, the inspector of an HTML block and the export status list:

- tags and attributes removed for safety (`script`, frames, forms, media, `on*` handlers, `srcset`, …);
- external links (`http:`, `//host`): nothing is fetched from the network; use project images as `assets/<file name>` or a bare file name, or `data:` URLs;
- a missing project file, stylesheet or markup;
- text that overflows its box;
- engine errors.

In the markup tab the editor also underlines them where they are: the tag a removed tag, missing file or external link was found in (a removed attribute by its name), and the tag whose text first overflows (found from the engine's layout as for preview → code). It also underlines `{{…}}` that name no column, variable, system field or keyword. Hover a squiggle, or press F8, for the message.

## Security

User HTML never enters the page's DOM. It is parsed, cleaned (above) and handed to the engine as a string, which draws it to SVG; only project assets and `data:` URLs load.

## Code

| Where                                                                              | What                                                                            |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `packages/core` `model/markup.ts`, `presets/htmlCard.ts`, `presets/htmlSamples.ts` | Model, new HTML card, samples.                                                  |
| `packages/render-html` `prepare.ts`, `bind.ts`, `sanitize.ts`, `text.ts`           | Bindings and cleaning → `{ html, css, issues }`.                                |
| `packages/render-html` `engine/takumi.ts`                                          | `HtmlEngine` on Takumi: fonts, 4× layout, SVG, overflow.                        |
| `packages/render-html` `blocks.ts`                                                 | `HtmlBlocks`: two-pass drawing for the synchronous SVG renderer, cache, issues. |
| `packages/render-html` `locate.ts`                                                 | `locateSource`: the source tag at a point of a drawn block.                     |
| `apps/web/src/html`                                                                | Live blocks for on-screen renders (`useHtmlBlocks` in `useRenderContext`).      |
| `apps/web/src/export/htmlBlocks.ts`                                                | The export's pass over every card.                                              |
| `apps/web/src/code`                                                                | Code tabs, Monaco, completion, markup preview.                                  |
