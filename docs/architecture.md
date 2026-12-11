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
| `packages/platform`   | `Platform` interface plus web (IndexedDB), desktop (Tauri plugins, `@ttb/platform/desktop`) and in-memory implementations.                                                                                                                                  | core, idb, @tauri-apps/\*   |
| `packages/render-svg` | Component → SVG string. Used by the canvas, previews and export.                                                                                                                                                                                            | core                        |
| `packages/export`     | Print export without DOM: sheet layout (`imposeSheets`), duplex backs (`backSheet`, `printPages`, `cardBack`), what to export per language with file names (`planExport`), sheet SVG with crop marks (`pageSvg`), Tabletop Simulator sheets and atlas JSON. | core, render-svg. No DOM.   |
| `apps/web`            | React 19 app: router, workbench, editor, library, i18n of the UI.                                                                                                                                                                                           | all packages                |
| `apps/desktop`        | Tauri 2 shell that loads the web build and registers the Tauri plugins the desktop `Platform` calls.                                                                                                                                                        | Tauri plugins               |

Package names are `@ttb/<name>`.

## Platform boundary

Everything that differs between browser and desktop sits behind `Platform` (`packages/platform/src/index.ts`): project store, content-addressed asset store, storage quota/persistence, file pick and save, project folders on disk (`folders`, optional), system fonts, dialogs, plus `capabilities` flags (`watch`, `systemFonts`, `folders`, `saveInPlace`). The app gets the implementation at startup through React context (`apps/web/src/platform/context.ts`); core, editor and export never call browser or OS APIs directly. `createMemoryPlatform` backs unit tests.

System fonts (`FontProvider`): `listSystemFonts` names installed families; `loadSystemFont(face)`, where the platform can read font files (desktop: Rust `fontdb` in `apps/desktop/src-tauri/src/fonts.rs`, which scans the system once on first use), returns the file of the nearest installed face with its PostScript name. A collection (`.ttc`) comes whole, and `FontLibrary` picks the named face from it.

Project folders (`FolderAccess`): `pick` returns a `FolderRef` (`id`, `name`), plain data the app can keep; `ensureAccess` asks the user again after a reload (call it from a click); `read` returns every file except hidden ones (`.git`); `write` removes, then writes, so a case-only rename survives case-insensitive disks. On the web it uses the File System Access API (`showDirectoryPicker`, Chromium only) and keeps handles in IndexedDB; `capabilities.folders` is false and `folders` absent elsewhere.

The app picks the implementation at start-up (`apps/web/src/platform/createPlatform.ts`): `detectRuntime` looks for Tauri's globals, and only then `@ttb/platform/desktop` is imported, so no Tauri code reaches the web build's first load. `createDesktopPlatform` (`packages/platform/src/desktop`) uses Tauri's `fs` and `dialog` plugins behind small interfaces (`DesktopApi`, faked in tests): native open and save dialogs, and folders by absolute path (`FolderRef.id` is the path, so nothing is kept per folder). Working copies and asset bytes stay in the webview's storage, as on the web. File access has no static scope in `apps/desktop/src-tauri/capabilities/default.json`: only files and folders the user picked in a dialog are reachable, and the `persisted-scope` plugin keeps them reachable after a restart.

## Rendering

One renderer, `packages/render-svg`, turns a component face into SVG whose user units are millimetres (`svgDocument`), so the same markup is the editor canvas, the thumbnails and the print output ([ADR 0004](adr/0004-single-svg-renderer.md)). The editor converts the SVG node tree to React elements (`apps/web/src/editor/toReact.tsx`) and draws selection and handles as overlays on top.

## Print export

`packages/export` turns a print profile into pages without touching the DOM. `planExport(project, target, profile, date)` lists the cards of a deck, a component or the whole project (every deck, then components no deck draws) for each export language, each with its render scope, back (`cardBack` from core: the deck's back component, else the card's back side) and a unique file name from `fileNamePattern` (`{{Name}}`, `{{$locale}}`, `{{$index:03}}`). `imposeSheets` lays the cards out: a centred grid of trim + bleed cells, `gap` apart inside the margins, one card size per run of sheets. Round and hex tokens pack tighter (`packSheet` in `packing.ts`): offset lines like a honeycomb, circles in whichever direction holds more, `gap` kept between bleed outlines; such sheets are marked `packed` and get no straight crop marks. The profile's `packing: "grid"` turns this off. With duplex on, `printPages` follows each front sheet with its back sheet, mirrored across the flip edge (long edge on portrait paper flips sideways) and moved by the calibration offset. `pageSvg` draws a page as SVG in mm, each card clipped to its cell, with crop marks on the margins; the preview, PDF and PNG all use it. `ttsSheets` (10 × 7, last cell for the hidden card, ≤ 4096 px) and `atlasLayout`/`atlasJson` (one grid image, TexturePacker JSON hash) size the digital exports.

Exports draw text as curves, so files need no fonts: `RenderContext.outline` gets `libraryOutliner(FontLibrary)`, built on fontkit. `fontQueries` lists the faces the text needs; the web app (`apps/web/src/export`) loads them from the bundled Fontsource subsets (Noto Sans, Serif, Mono; latin and cyrillic) and the project's uploaded fonts, with Noto Sans as the glyph fallback. Families neither bundled nor uploaded are asked from the platform (`FontProvider.loadSystemFont`, desktop only), so on desktop text in an installed font such as Georgia also becomes curves; the export and HTML-engine callers pass the platform as `FontSources` (`assets` + `fonts`). The text inspector's font field (`editor/inspector/FontField.tsx`) groups the project's uploaded families, the built-in ones and, where export can read their files, the installed families (listed on first use), with a note under a chosen system font. Text no file covers stays `<text>` and is reported. The PDF writer (svg2pdf.js) can't draw SVG filters, so `flatPageSvg` draws each card through `flatCardArt`: top-level layers whose subtree has effects (every layer in the black-and-white variant) become PNG images at the profile DPI via a platform `Rasterizer` (the browser canvas on the web), the rest stays vector. Images go into exports as data: URLs (`assetDataUrls`). Digital exports are lists of files: `cardImageFiles` (a PNG per card face, no bleed), `ttsFiles` (sheets plus the back), `atlasFiles` (image plus JSON); the web app draws each image to PNG on a canvas (`writeFiles`), and `bundleFiles` hands one file over as is or several as a ZIP, with a folder per language. `runExport` (`apps/web/src/export`) ties it together: plan, fonts, images, then per language a PDF (`printPdf`: sheets through `flatPageSvg`, written by jsPDF + svg2pdf.js, loaded on demand) or PNG files, and one download. The bundle check budgets the first load and on-demand chunks separately; `@ttb/export` is marked side-effect free so fontkit stays out of the first load. `calibrationSheet` draws the duplex test page: crosses on the front, rulers on the back where the crosses should land (flip and current offset applied); the ruler value under each front line is added to the offset.

## State and editing

- The open project lives in a zustand store (`apps/web/src/state/projectStore.ts`).
- Every change is an immer recipe passed to `update()`. The store records immer patches and their inverses: that is undo/redo (200 steps). `begin()`/`commit()` group a drag into one step.
- Autosave writes the project to `Platform.projects` 400 ms after the last change. There is no Save button ([ADR 0005](adr/0005-local-first-storage.md)).
- A project can be kept in a folder on disk ([ADR 0006](adr/0006-file-based-project.md)). The library copy in `Platform.projects` stays the working copy; `withFolderSync` (`apps/web/src/state/folderSync.ts`) wraps `projects.save` so every autosave also writes the files that changed into the linked folder (`diffFiles`). It never removes files that are not the project's own (`projectPaths`), so README, notes and `.git` stay.
- Where `capabilities.projectsInFolders` holds (desktop), a linked project lives only in its folder: on its first save `withFolderSync` drops the working copy from `Platform.projects`, later saves write only the changed files into the folder, and `projects.load` reads the folder (once per session; later loads reuse the last saved state). `Platform.projects` then holds only projects not yet saved to a folder. The library lists recently opened folders (`state/recentFolders.ts`, in `localStorage`, at most 12) with their path and a «папка не найдена» mark for folders gone from disk; a click reopens the folder, ✕ drops it from the list.
- Folder watching (`capabilities.watch`, desktop: `FolderAccess.watch` on the fs plugin's `watch`, 300 ms batches, hidden paths dropped): while a linked project is open, `useFolderWatch` runs `reloadFromFolder` (`state/folderReload.ts`) on every change. It compares the folder with the files the sync last read or wrote (`FolderSync.known`; `parse` and `filesOf` turn files into a project and back), so the app's own writes are not changes, and files that are not the project's are ignored. Changes to files the editor has not written yet are a conflict: writes to the folder stop (`FolderSync.hold`) and `ConflictDialog` asks «Оставить мои» (other disk changes still come in), «Сохранить мои копией» (the editor's version goes to a `.ttb` via the save dialog, then the disk wins) or «Взять с диска». Otherwise the disk changes merge into the open document (`projectStore.reload`, which drops undo history) and a notice lists the files.
- Files the OS hands to the desktop app (`Platform.opens`): a folder or a `.ttb` from the launch arguments, a second launch (the app runs once, `tauri-plugin-single-instance` forwards the arguments and focuses the window) or a double-click on a `.ttb` (`bundle.fileAssociations`; on macOS an `Opened` event). The Rust side (`apps/desktop/src-tauri/src/opens.rs`) adds each path to the fs scope (a `.ttb` together with the folder next to it named after it), queues it and emits `open-requests`; the webview takes the queue with `take_open_requests`. A folder opens at once; a `.ttb` opens `UnpackDialog`, which checks the file (`unpackVerified`: schema version, asset hashes), offers the folder next to it (or another one), refuses a folder that already holds files, writes the project there and opens the folder. The `.ttb` itself is not changed.
- The desktop window (`Platform.window`): `NativeWindow` (mounted in the shell when the platform has a window) turns the app commands into the native menu bar (`app/nativeMenus.ts`: File / Edit / View / Help, both kinds of shortcut bound as accelerators, Cut / Copy / Paste / Select all as the OS's own items in Edit, Quit (Ctrl+Q) in File, an app menu first on macOS) and replaces the web ☰ button. The menu is rebuilt only when its labels, shortcuts or enabled states change, and a click runs the latest command with that id. The window title reads «● Project — /path/to/folder — Tabletop Builder», the ● shown until the autosave has written. `tauri-plugin-window-state` reopens the window at the size and place it was left. The page gets keys before the menu, so in-page shortcuts (the canvas's Ctrl+A, a text field's Ctrl+Z) keep working and a key the page handles does not also run its menu item.
- Links project id → `FolderRef` are kept in `localStorage` (`state/folderLinks.ts`). Opening a linked project from the library asks for folder access (browsers need a click after a reload) and reloads it from disk first, so changes made outside the app (git pull, edited CSV) show up; images edited on disk get new ids (`rehashAssets`). Library commands: "Open folder" and "Save to folder…" (Chromium only, `capabilities.folders`).
- Editor-only state (selection, zoom, pan, card side; later the preview language) stays in the editor store (`apps/web/src/editor/editorStore.ts`) and is never saved into the document.
- Workbench UI state (open tabs, panel widths, collapsed tree nodes) is kept in `localStorage`.

## UI

- Routes (`apps/web/src/app/routes.tsx`): `/` library, `/p/:projectId` workbench with the project overview, `/p/:projectId/c/:componentId` component editor (the side switch shows «Лицо», «Рубашка» or «Обе»: both draws the back right of the face, a click on a side edits it, the back is added when first shown; its tool bar chip picks the deck card that fills the template: decks whose cards use the component, ← → through them, the preview language; the choice is editor state in `usePreviewRows`; a template opens as «Без данных», the bare template with its `{{fields}}` as written, until a deck is picked; a strip under the canvas lists those cards with a badge on cards that have problems, and a click previews one; the inspector's «Данные» section binds text, image, fill and stroke to a column, a `{{…}}` template, a lookup table or an expression, and sets when the layer shows with the condition builder; fields come from the tables of decks that use the component and project variables; «Только эта карта» routes canvas and inspector edits into the previewed card's `Deck.overrides` via `useCardEdits`: the recipe runs on a copy of the card and `diffPatches` stores what differs from the template, with «Сбросить к шаблону» per layer; a variant (`Component.extends`, made with «Создать вариант» in the tree and nested under its base) opens resolved over its base, and `useVariantEdits` keeps only its differences in `patches`, with «Вернуть как в базе»; insert, delete, reorder, duplicate, group and image placing go through the same edit target, so a variant or one card can add, remove and move layers: added ones are marked «добавлен здесь» in the layers list and removed base layers can be restored under it), `/p/:projectId/t/:tableId` table (a virtual grid on TanStack Virtual; spreadsheet keys, column menu, row trash, TSV paste and fill down; edits go through the project store via `useTableActions`, so undo works; `?row=<id>` scrolls to and picks a row), `/p/:projectId/d/:deckId` deck (settings in the properties sidebar; the tool bar switches «Лицо», «Рубашка» or «Обе» (the back is `cardBack` from core: the deck's back component, else the card's own back side; a missing back is a grey «Нет рубашки» box) and sizes the cards with a slider or Ctrl + wheel; a search field (any cell of the row, in the preview language), «Порядок» and «Группы» by any column and «Копии стопкой» / «Каждая копия отдельно» rearrange the cards without touching the deck or its print order (`deck/arrangeDeck.ts`; stacked by default: one tile per row with ×N, group titles stick and fold); side, size, order, groups and stacking are kept per deck in localStorage (`deck/deckViewPrefs.ts`), never in the project, the search is not kept; the cards lie on the cutting mat like the canvas; every card from `expandDeck`, drawn with `cardContext` in the preview language once it scrolls into view; the deck filter is edited with `ui/ConditionBuilder`: field · operator · value rows with AND/OR, or an expression, and switching to the expression keeps the rows' meaning via `conditionsExpr`; a click or the arrow keys (Home/End too; ↑ ↓ by on-screen rows, `deck/gridNav.ts`) select a card, kept in the URL as `?card=N` so the Problems panel can point at one; the sidebar then shows «Карта» (place in the deck, copy, template) and «Данные строки»: every cell of its row in the preview language, saved to the table on Enter or leaving the field (read-only for a table linked to a Google Sheet), with the deck settings folded below; the status bar names the selected card; Enter, Space, a double click or the faint ⤢ in a card's corner opens `CardViewer`: the card full-window, turned over by Space, a click or a sideways drag (`useCardFlip`, a CSS 3D turn, none under reduced motion), ← → through the cards in view order, zoom (`useZoom` from the sheet viewer) and bleed, its row on the right and a strip of all cards below; every card action comes from one list, `deck/deckCardActions.ts`, shown in the right-click menu (`ui/PopupMenu`, also Shift+F10), the card sidebar and the viewer: F2 (or E) edits the template previewing this card (`usePreviewRows.pick` with its place among the deck's cards of that template), «Править только эту карту» does the same in «Только эта карта» mode, «Строка в таблице» opens `t/:id?row=`, «Дублировать строку» adds a copy of the row below it, and «Сохранить PNG карты» draws the face like the card PNG export (`export/cardPng.ts`, loaded on first use); a card's copies change with − ×N + on the tile (on hover or when selected) and in the sidebar, «Добавить копию» / «Убрать копию» / «Убрать из колоды» in the menu, or + − Del on a focused card: core `setRowCopies` writes the deck's count column, and when the deck has none adds a number column «Копии» and makes it the count column in the same undo step (blank counts are one copy; 0 drops the card and keeps the row); a card with a problem carries an amber mark whose tooltip lists them (`deck/cardProblems.ts`: text overflow and missing images from the shared `cardIssues` drawing in the default language, bad copy counts and unknown variants from `expandDeck`, translatable cells empty in the preview language) and the sidebar lists them too; a pencil mark shows a card with its own edits (`Deck.overrides`); «Только с проблемами» in the tool bar, offered while some card has one, narrows the grid to those cards (tab state, not saved); closing selects the last card shown; with the deck open the Ctrl+K palette adds «Открыть карту…» (a second list of the cards in view order, found by name, opened large), the selected card's «Добавить копию» / «Убрать копию» / «Дублировать строку» / «Сохранить PNG карты» from the same action list, and the problems filter, via `deck/usePaletteCommands.ts`); «Раздать руку» (tool bar and palette) fans out N random cards of the deck, copies included (`HandViewer`; 5 by default), dealt by core `dealHand` with a seed shown and editable in its bar so a hand can be repeated, «Раздать ещё» picks a new seed, and a click opens a dealt card in `CardViewer`). The Problems panel adds deck diagnostics from core (`deckDiagnostics`: bad copy counts, unknown variants, broken filters) and card problems found by drawing every deck's cards in the default language (`workbench/cardIssues.ts` → `renderIssues`: text overflow, bound image with no file); a click opens the card in its deck., `/p/:projectId/p/:profileId` print profile (settings in the properties sidebar; the tool bar picks what to print, `?of=deck:<id>`, `component:<id>` or the whole project, and the language; the pages are previewed with `pageSvg` as the PDF lays them out, and a click opens a page full-window (`SheetViewer`: zoom up to 8× with buttons, Ctrl+wheel or + − 0, drag to pan, ← → through pages); «Скачать» asks first when the project has problems, then loads the export code on demand and saves a PDF, card PNGs, TTS sheets or an atlas; «Экспорт» in the title bar, the palette and Ctrl+P open the first print profile, made if missing, set to the open deck or component), `/p/:projectId/translations` translations (S13: every text from `projectTexts` as source → target language rows, «Без перевода» filter, search, one CSV for the whole project; a row's place opens its table row via `?row=<id>` or the variables / keywords tab; opened from the tree's ⋯ menu and the palette), `/p/:projectId/resources/:section` resources. Each workbench tab keeps its own URL.
- The workbench is an IDE-like layout: resource tree with fixed categories and user folders (`RESOURCE_CATEGORIES`, `Project.folders`), outline (layers), tabs with preview/pinned mode, problems panel, command palette (Ctrl+K; the open editor can add its own items while mounted with `useOfferCommands` from `workbench/editorCommands.ts`, listed first, and an item can lead to a second list instead of running).
- App commands: one list (`apps/web/src/app/commands.ts`, a zustand store filled by `useRegisterCommands`) holds the File / Edit / View / Help commands. `AppCommands` (mounted in the shell) adds new project (`/?new` opens the dialog), open folder, open .ttb, recent folders and About; `useWorkbenchCommands` adds the open project's save as .ttb, export, close, undo/redo, search and panel toggles while the workbench is mounted. The web ☰ button in the title bar (`AppMenu`) lists them by menu, the Ctrl+K palette offers those not marked `menuOnly`, and the desktop builds its native menu bar from the same list. A command's `shortcut` is a key the app itself handles everywhere; `nativeShortcut` (Ctrl+N, Ctrl+O, Ctrl+W…) is only bound by the native menu, since a browser keeps those keys. Undo and redo from a menu undo typing first when the caret is in a text field.
- Keyboard shortcuts: one keymap (`apps/web/src/keymap`). `catalog.ts` lists every action with its scope (global ⊃ workbench ⊃ tree / editor / deck / viewer / table / play), label and up to two default keys in Tauri accelerator syntax (`CmdOrCtrl+Shift+Z`, `Ctrl+Tab`, `F5`, `Plus`); navigation keys (Esc, Enter, arrows) are listed as fixed. The user's own keys live in localStorage (`ttb:keymap`, only the changed actions; an empty list unbinds), like the theme, not in the project. Screens listen through `useHotkeys(handlers)` (window keys; text fields keep plain keys, Ctrl/⌘ shortcuts and Esc still work) or `pressedAction(e, ids, overrides)` (keys on a focused element: tree rows, deck tiles, the table grid, Play); both read the keymap at each press, so a rebinding works at once. Letters and digits match by key position (`KeyboardEvent.code`), so shortcuts work with any layout; punctuation matches the typed character or the US character of that key. A conflict is the same key in one scope or a scope and its parent (`conflicts.ts`). An `AppCommand` can name its `hotkey` action: menus, the palette and the native menu then show its current key. The hotkeys page (`/keys`, Help → Hotkeys, Ctrl+/) lists the keymap by scope with search, recording a new key, a second key, «Take it» on a conflict, reset, presets (default, like Figma, like Photoshop) and a JSON keys file; `?` opens a cheat sheet of the keys the open screen handles (`useHotkeys` announces its actions in `activeHotkeys.ts`).
- UI strings are in Russian and English (`apps/web/src/i18n/messages`, `defineMessages(ru, en)`); this is separate from the project's content languages.
- The web build works offline after the first visit (service worker, see [deployment.md](deployment.md)); projects were already local.
- Styles: plain CSS files with design tokens in `apps/web/src/styles/tokens.css`; light and dark themes; Noto fonts bundled with the app.

## Storage

- Web: IndexedDB database `tabletop-builder` with stores `projects`, `summaries` and `folders` (directory handles by `FolderRef.id`, since version 2). Asset bytes (keyed by SHA-256, shared between projects) live as files in the Origin Private File System, folder `assets/` (`packages/platform/src/web/opfsAssets.ts`). Assets saved by older versions in the IndexedDB `assets` store are moved there in the background at start-up and on first read; browsers without a writable OPFS keep using that store.
- Project folder: one JSON per resource, named by resource name; `.ttb` is a zip of exactly that folder ([ADR 0006](adr/0006-file-based-project.md), [file-format.md](file-format.md)).

## Roadmap stages

0 scaffold → 1 model, storage, `Platform` → 2 canvas editor (+ templates, icons, variables, IDE workbench) → 3 data tables and decks → 4 print and PDF → 5 Tauri desktop (+ CLI `ttb build`, CMYK) → 6 moving parts (+ cut-line file) → 7 boards and tokens → 8 boxes and deck sandbox. Stages 0–4 are done; stage 5 is done without the CLI, CMYK and auto-update (postponed); stages 6 and 7 are mostly merged (cut lines, grids and tracks are in review).

The model already holds fields for later stages (moving parts, print profiles, effects, export flags) so documents need no breaking change when the UI arrives.

## Components and status

Every package, module and screen the plan needs, with the stage that brings it. Screen codes S1–S13 come from the UI/UX plan. Status: ✅ done, 🟡 partly done, ⏳ planned, ⏸ postponed.

| Layer    | Component              | Role                                                                       | Stage | Status                                     |
| -------- | ---------------------- | -------------------------------------------------------------------------- | ----- | ------------------------------------------ |
| apps     | `apps/web`             | React app; works offline (PWA)                                             | 0     | ✅                                         |
| apps     | `apps/desktop`         | Tauri 2 app: folder projects, native menu, system fonts, release workflow  | 0 / 5 | ✅ unsigned, no auto-update                |
| apps     | `apps/cli`             | `ttb build project --pdf` without UI, for CI and scripts                   | 5     | ⏸                                          |
| web      | `library`              | S1 project library                                                         | 2     | ✅                                         |
| web      | `project`, `workbench` | S2 overview; tree, tabs, problems, palette                                 | 2     | ✅                                         |
| web      | `editor`               | S3 canvas, layers, inspector, data bindings, card edits, variants, parts   | 2–6   | ✅                                         |
| web      | `code`, `html`         | HTML/CSS templates: markup and style tabs (Monaco), live preview           | 2     | ✅                                         |
| web      | `resources`            | S10 variables, icons, keywords                                             | 2     | ✅                                         |
| web      | `table`                | S4 tables: CSV, XLSX, Google Sheet                                         | 3     | ✅                                         |
| web      | `translations`         | S13 every project text, source → target, whole-project CSV                 | 3     | ✅                                         |
| web      | `deck`                 | S5 all cards of a deck, card viewer, deal a hand                           | 3     | ✅                                         |
| web      | `print`, `export`      | S8 print profile, PDF, PNG, TTS, atlas, big boards on several pages        | 4 / 7 | 🟡 cut lines in review                     |
| web      | `play`                 | S6 Play mode: turn dials, move sliders                                     | 6     | ✅                                         |
| web      | board editor           | S7 hex and square grids, terrain, tracks                                   | 7     | 🟡 tokens and tiling done; grids in review |
| web      | `box`, `sandbox`       | S12 box from a dieline; S11 shuffle, draw, discard                         | 8     | ⏳                                         |
| packages | `render-svg`           | component → SVG                                                            | 2     | ✅                                         |
| packages | `render-html`          | HTML/CSS template → SVG via Takumi                                         | 2     | ✅                                         |
| packages | `export`               | imposition, duplex, PDF, TTS, atlas, parts apart, tiling; cut lines, CMYK  | 4–7   | 🟡 cut lines in review, CMYK ⏸             |
| packages | `platform`             | web (IndexedDB + OPFS), memory, Tauri                                      | 1 / 5 | ✅                                         |
| core     | `model`, `file`        | schemas, migrations, project folder, `.ttb`, CSV, XLSX                     | 1     | ✅                                         |
| core     | `tree`, `presets`      | project tree, folders, references; presets and sizes                       | 2     | ✅                                         |
| core     | `data`, `locale`       | bindings, structural patches, decks, expressions; languages, project texts | 3     | ✅                                         |
| core     | `mechanics`, `outline` | parts and joints, limits, start values; component shapes                   | 6 / 7 | ✅                                         |
| core     | dielines               | box dielines                                                               | 8     | ⏳                                         |

## Use cases

Actors and what they do with the app. Stage in brackets; ⏳ = planned or in review, ⏸ = postponed.

```mermaid
flowchart LR
  designer([Designer])
  translator([Translator])
  sheet([Google Sheet])
  cli([CI / script])
  printer([Home printer])
  shop([Print shop])
  plotter([Cutting plotter])
  tester([Playtester])
  vtt([TTS / Screentop])
  subgraph app [Tabletop Builder]
    uc1(Draw a card template, visual or HTML/CSS · 2)
    uc2(Fill a table, import CSV / XLSX · 3)
    uc3(Bind layers to data · 3)
    uc4(Build a deck, edit one card or a variant · 3)
    uc5(Translate every text · 3)
    uc6(Refresh from a Google Sheet · 3)
    uc7(Keep the project in a folder / git · 1 / 5)
    pe1(Check problems and download a print PDF · 4)
    pe2(Calibrate duplex · 4)
    pe3(Export PNG, TTS sheets, atlas · 4)
    pe4(ttb build · 5 ⏸)
    pe5(CMYK PDF/X · 5 ⏸)
    pe6(Cut-line file · 6 ⏳)
    pl1(Play mode: turn dials · 6)
    pl2(Tokens, big boards on pages · 7)
    pl4(Grids and tracks · 7 ⏳)
    pl3(Boxes, deck sandbox · 8 ⏳)
  end
  designer --- uc1 & uc2 & uc3 & uc4 & uc7 & pe1 & pe3 & pl2 & pl4
  translator --- uc5
  sheet --- uc6
  cli --- pe4
  printer --- pe1 & pe2
  shop --- pe5
  plotter --- pe6
  tester --- pl1 & pl3
  vtt --- pe3
```
