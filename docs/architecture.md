# Architecture

Tabletop Builder is a local-first web app for designing printable tabletop game assets: cards, character cards with moving parts, boards, tokens, sheets and boxes. The web build is the primary target; a Tauri 2 desktop app wraps the same build ([ADR 0002](adr/0002-web-first-tauri-desktop.md)).

## Terms

One word per idea, in code and in the UI (RU in brackets):

- **Component** (компонент): one drawn game object (card, character sheet, board, token, sheet, box) with a size in mm and face/back layers.
- **Resource** (ресурс): any item of the project tree, components included. Each category opens as its own tab; there is no separate "Resources" page or panel.
- **Template** (шаблон): only the role of a component in a deck (`Deck.template`). A deleted one is reported as "component deleted".
- **Preset** (заготовка): a starter to create a project or a component from (`COMPONENT_PRESETS`, project presets in the library).
- **Table** (таблица): the data category; rows feed decks. Not called "Data" anywhere.

## Packages

pnpm workspace, TypeScript in strict mode everywhere ([ADR 0003](adr/0003-typescript-monorepo-pure-core.md)).

```text
apps/web ──────────┬──> packages/render-svg ──> packages/core
  (React, Vite)    ├──> packages/platform ────> packages/core
                   └──> packages/core
apps/desktop ──> apps/web build (Tauri 2 shell)
packages/export ──> packages/render-svg, packages/core
```

| Package               | Responsibility                                                                                                                                                                                                                                              | May use                     |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `packages/core`       | Model (zod schemas, types, migrations), units in mm, geometry, rich text, locale resolution and diagnostics, project tree, presets, `.ttb` pack.                                                                                                            | zod, fflate. No DOM or I/O. |
| `packages/platform`   | `Platform` interface plus web (IndexedDB) and in-memory implementations.                                                                                                                                                                                    | core, idb                   |
| `packages/render-svg` | Component → SVG string. Used by the canvas, previews and export.                                                                                                                                                                                            | core                        |
| `packages/export`     | Print export without DOM: sheet layout (`imposeSheets`), duplex backs (`backSheet`, `printPages`, `cardBack`), what to export per language with file names (`planExport`), sheet SVG with crop marks (`pageSvg`), Tabletop Simulator sheets and atlas JSON. | core, render-svg. No DOM.   |
| `apps/web`            | React 19 app: router, workbench, editor, library, i18n of the UI.                                                                                                                                                                                           | all packages                |
| `apps/desktop`        | Tauri 2 shell that loads the web build. Desktop `Platform` comes with the desktop stage.                                                                                                                                                                    | —                           |

Package names are `@ttb/<name>`.

## Platform boundary

Everything that differs between browser and desktop sits behind `Platform` (`packages/platform/src/index.ts`): project store, content-addressed asset store, storage quota/persistence, file pick and save, project folders on disk (`folders`, optional), system fonts, dialogs, plus `capabilities` flags (`watch`, `systemFonts`, `folders`, `saveInPlace`). The app gets the implementation at startup through React context (`apps/web/src/platform/context.ts`); core, editor and export never call browser or OS APIs directly. `createMemoryPlatform` backs unit tests.

Project folders (`FolderAccess`): `pick` returns a `FolderRef` (`id`, `name`), plain data the app can keep; `ensureAccess` asks the user again after a reload (call it from a click); `read` returns every file except hidden ones (`.git`); `write` removes, then writes, so a case-only rename survives case-insensitive disks. On the web it uses the File System Access API (`showDirectoryPicker`, Chromium only) and keeps handles in IndexedDB; `capabilities.folders` is false and `folders` absent elsewhere.

## Rendering

One renderer, `packages/render-svg`, turns a component face into SVG whose user units are millimetres (`svgDocument`), so the same markup is the editor canvas, the thumbnails and the print output ([ADR 0004](adr/0004-single-svg-renderer.md)). The editor converts the SVG node tree to React elements (`apps/web/src/editor/toReact.tsx`) and draws selection and handles as overlays on top.

## Print export

`packages/export` turns a print profile into pages without touching the DOM. `planExport(project, target, profile, date)` lists the cards of a deck, a component or the whole project (every deck, then components no deck draws) for each export language, each with its render scope, back (`cardBack` from core: the deck's back component, else the card's back side) and a unique file name from `fileNamePattern` (`{{Name}}`, `{{$locale}}`, `{{$index:03}}`). `imposeSheets` lays the cards out: a centred grid of trim + bleed cells, `gap` apart inside the margins, one card size per run of sheets. With duplex on, `printPages` follows each front sheet with its back sheet, mirrored across the flip edge (long edge on portrait paper flips sideways) and moved by the calibration offset. `pageSvg` draws a page as SVG in mm, each card clipped to its cell, with crop marks on the margins; the preview, PDF and PNG all use it. `ttsSheets` (10 × 7, last cell for the hidden card, ≤ 4096 px) and `atlasLayout`/`atlasJson` (one grid image, TexturePacker JSON hash) size the digital exports.

Exports draw text as curves, so files need no fonts: `RenderContext.outline` gets `libraryOutliner(FontLibrary)`, built on fontkit. `fontQueries` lists the faces the text needs; the web app (`apps/web/src/export`) loads them from the bundled Fontsource subsets (Noto Sans, Serif, Mono; latin and cyrillic) and the project's uploaded fonts, with Noto Sans as the glyph fallback. Text no file covers stays `<text>` and is reported. The PDF writer (svg2pdf.js) can't draw SVG filters, so `flatPageSvg` draws each card through `flatCardArt`: top-level layers whose subtree has effects (every layer in the black-and-white variant) become PNG images at the profile DPI via a platform `Rasterizer` (the browser canvas on the web), the rest stays vector. Images go into exports as data: URLs (`assetDataUrls`). Digital exports are lists of files: `cardImageFiles` (a PNG per card face, no bleed), `ttsFiles` (sheets plus the back), `atlasFiles` (image plus JSON); the web app draws each image to PNG on a canvas (`writeFiles`), and `bundleFiles` hands one file over as is or several as a ZIP, with a folder per language. `runExport` (`apps/web/src/export`) ties it together: plan, fonts, images, then per language a PDF (`printPdf`: sheets through `flatPageSvg`, written by jsPDF + svg2pdf.js, loaded on demand) or PNG files, and one download. The bundle check budgets the first load and on-demand chunks separately; `@ttb/export` is marked side-effect free so fontkit stays out of the first load. `calibrationSheet` draws the duplex test page: crosses on the front, rulers on the back where the crosses should land (flip and current offset applied); the ruler value under each front line is added to the offset.

## State and editing

- The open project lives in a zustand store (`apps/web/src/state/projectStore.ts`).
- Every change is an immer recipe passed to `update()`. The store records immer patches and their inverses: that is undo/redo (200 steps). `begin()`/`commit()` group a drag into one step.
- Autosave writes the project to `Platform.projects` 400 ms after the last change. There is no Save button ([ADR 0005](adr/0005-local-first-storage.md)).
- A project can be kept in a folder on disk ([ADR 0006](adr/0006-file-based-project.md)). The library copy in `Platform.projects` stays the working copy; `withFolderSync` (`apps/web/src/state/folderSync.ts`) wraps `projects.save` so every autosave also writes the files that changed into the linked folder (`diffFiles`). It never removes files that are not the project's own (`projectPaths`), so README, notes and `.git` stay.
- Links project id → `FolderRef` are kept in `localStorage` (`state/folderLinks.ts`). Opening a linked project from the library asks for folder access (browsers need a click after a reload) and reloads it from disk first, so changes made outside the app (git pull, edited CSV) show up; images edited on disk get new ids (`rehashAssets`). Library commands: "Open folder" and "Save to folder…" (Chromium only, `capabilities.folders`).
- Editor-only state (selection, zoom, pan, card side; later the preview language) stays in the editor store (`apps/web/src/editor/editorStore.ts`) and is never saved into the document.
- Workbench UI state (open tabs, panel widths, collapsed tree nodes) is kept in `localStorage`.

## UI

- Routes (`apps/web/src/app/routes.tsx`): `/` library, `/p/:projectId` workbench with the project overview, `/p/:projectId/c/:componentId` component editor (the side switch shows «Лицо», «Рубашка» or «Обе»: both draws the back right of the face, a click on a side edits it, the back is added when first shown; its tool bar chip picks the deck card that fills the template: decks whose cards use the component, ← → through them, the preview language; the choice is editor state in `usePreviewRows`; a template opens as «Без данных», the bare template with its `{{fields}}` as written, until a deck is picked; a strip under the canvas lists those cards with a badge on cards that have problems, and a click previews one; the inspector's «Данные» section binds text, image, fill and stroke to a column, a `{{…}}` template, a lookup table or an expression, and sets when the layer shows with the condition builder; fields come from the tables of decks that use the component and project variables; «Только эта карта» routes canvas and inspector edits into the previewed card's `Deck.overrides` via `useCardEdits`: the recipe runs on a copy of the card and `diffPatches` stores what differs from the template, with «Сбросить к шаблону» per layer; a variant (`Component.extends`, made with «Создать вариант» in the tree and nested under its base) opens resolved over its base, and `useVariantEdits` keeps only its differences in `patches`, with «Вернуть как в базе»; insert, delete, reorder, duplicate, group and image placing go through the same edit target, so a variant or one card can add, remove and move layers: added ones are marked «добавлен здесь» in the layers list and removed base layers can be restored under it), `/p/:projectId/t/:tableId` table (a virtual grid on TanStack Virtual; spreadsheet keys, column menu, row trash, TSV paste and fill down; edits go through the project store via `useTableActions`, so undo works; `?row=<id>` scrolls to and picks a row), `/p/:projectId/d/:deckId` deck (settings in the properties sidebar; the tool bar switches «Лицо», «Рубашка» or «Обе» (the back is `cardBack` from core: the deck's back component, else the card's own back side; a missing back is a grey «Нет рубашки» box) and sizes the cards with a slider or Ctrl + wheel; a search field (any cell of the row, in the preview language), «Порядок» and «Группы» by any column and «Копии стопкой» / «Каждая копия отдельно» rearrange the cards without touching the deck or its print order (`deck/arrangeDeck.ts`; stacked by default: one tile per row with ×N, group titles stick and fold); side, size, order, groups and stacking are kept per deck in localStorage (`deck/deckViewPrefs.ts`), never in the project, the search is not kept; the cards lie on the cutting mat like the canvas; every card from `expandDeck`, drawn with `cardContext` in the preview language once it scrolls into view; the deck filter is edited with `ui/ConditionBuilder`: field · operator · value rows with AND/OR, or an expression, and switching to the expression keeps the rows' meaning via `conditionsExpr`; `?card=N` scrolls to and marks a card). The Problems panel adds deck diagnostics from core (`deckDiagnostics`: bad copy counts, unknown variants, broken filters) and card problems found by drawing every deck's cards in the default language (`workbench/cardIssues.ts` → `renderIssues`: text overflow, bound image with no file); a click opens the card in its deck., `/p/:projectId/p/:profileId` print profile (settings in the properties sidebar; the tool bar picks what to print, `?of=deck:<id>`, `component:<id>` or the whole project, and the language; the pages are previewed with `pageSvg` as the PDF lays them out, and a click opens a page full-window (`SheetViewer`: zoom up to 8× with buttons, Ctrl+wheel or + − 0, drag to pan, ← → through pages); «Скачать» asks first when the project has problems, then loads the export code on demand and saves a PDF, card PNGs, TTS sheets or an atlas; «Экспорт» in the title bar, the palette and Ctrl+P open the first print profile, made if missing, set to the open deck or component), `/p/:projectId/translations` translations (S13: every text from `projectTexts` as source → target language rows, «Без перевода» filter, search, one CSV for the whole project; a row's place opens its table row via `?row=<id>` or the variables / keywords tab; opened from the tree's ⋯ menu and the palette), `/p/:projectId/resources/:section` resources. Each workbench tab keeps its own URL.
- The workbench is an IDE-like layout: resource tree with fixed categories and user folders (`RESOURCE_CATEGORIES`, `Project.folders`), outline (layers), tabs with preview/pinned mode, problems panel, command palette.
- UI strings are in Russian and English (`apps/web/src/i18n/messages`, `defineMessages(ru, en)`); this is separate from the project's content languages.
- The web build works offline after the first visit (service worker, see [deployment.md](deployment.md)); projects were already local.
- Styles: plain CSS files with design tokens in `apps/web/src/styles/tokens.css`; light and dark themes; Noto fonts bundled with the app.

## Storage

- Web: IndexedDB database `tabletop-builder` with stores `projects`, `summaries` and `folders` (directory handles by `FolderRef.id`, since version 2). Asset bytes (keyed by SHA-256, shared between projects) live as files in the Origin Private File System, folder `assets/` (`packages/platform/src/web/opfsAssets.ts`). Assets saved by older versions in the IndexedDB `assets` store are moved there in the background at start-up and on first read; browsers without a writable OPFS keep using that store.
- Exchange: `.ttb` file, see [file-format.md](file-format.md).
- **Planned:** the project becomes a folder of files (one JSON per resource) and `.ttb` a zip of exactly that folder ([ADR 0006](adr/0006-file-based-project.md)).

## Roadmap stages

0 scaffold → 1 model, storage, `Platform` → 2 canvas editor (+ templates, icons, variables, IDE workbench) → 3 data tables and decks → 4 print and PDF → 5 Tauri desktop (+ CLI `ttb build`, CMYK) → 6 moving parts (+ cut-line file) → 7 boards and tokens → 8 boxes and deck sandbox.

The model already holds fields for later stages (moving parts, print profiles, effects, export flags) so documents need no breaking change when the UI arrives.
