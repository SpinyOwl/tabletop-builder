# Data model

Source of truth: zod schemas in `packages/core/src/model`. Types come from them; every document is validated on load.

| Entity         | File           | Notes                                                                                                                                                                                    |
| -------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Project`      | `project.ts`   | `schemaVersion`, components, decks, tables, `variables`, icons, keywords, assets, fonts, print profiles, `folders`, `locales` + `defaultLocale`, `translationTable`, `fallbackFonts`.    |
| `Component`    | `component.ts` | `kind` (card, character, board, token, sheet, box), size/radius/bleed/safe in mm, `face`/`back` groups, `extends` + `patches` for variants, `parts` and `joints` (rotate, slide).        |
| `Node`         | `node.ts`      | group, rect, ellipse, path, text, image, gear, grid, `repeat`, dieline. Shared: transform, mask (`alpha`/`subtract`), `effects`, `export` flags (print, digital, guide, lowInk), `bind`. |
| `RichText`     | `richtext.ts`  | Runs: text with style, `:icon:`, `{{keyword:X}}`, `{{t:key}}` (translation), `{{field}}`, break. `parseRichText` turns cell markup into runs.                                            |
| `Binding`      | `binding.ts`   | `template` (`{{name}}`), `lookup` (lookup table by key), `expr` (advanced), `when` (condition builder).                                                                                  |
| `Table`        | `data.ts`      | Typed columns (optionally `translatable`), rows, optional `key` (lookup table), `source` (local, csv, xlsx, Google Sheet link), `trash`.                                                 |
| `Deck`         | `data.ts`      | Template × table; `templateColumn`, `countColumn`, `filter`, `overrides` (row → node → patch).                                                                                           |
| `PrintProfile` | `print.ts`     | Paper, margins, gap, bleed, marks, duplex with offset, variant (full, lowInk, bw), RGB/CMYK, DPI, `locales` (default, all or a list), file name pattern.                                 |
| `Folder`       | `project.ts`   | User folder inside one fixed tree category (`RESOURCE_CATEGORIES`); `parent` nests folders. Resources point to it via `folder`.                                                          |
| `Asset`        | `project.ts`   | Image or font addressed by SHA-256.                                                                                                                                                      |

Field lookup for `{{x}}` (`cardField` in `packages/core/src/data/cardFields.ts`): row column → project variable. A card's own edits are node patches (`Deck.overrides`) applied over the bound template, so they win without a field step. System fields start with `$` (`$index`, `$copy`, `$total`, `$date`, `$locale`). `{{row.x}}` and `{{project.x}}` pick one source. The `lookup` binding (`lookupValue`) finds a lookup table by id or name, the row whose key column equals the key as text, and reads a column by id or name.

## Table edits

`packages/core/src/data` holds table edits as functions that mutate a `Table`, so the web store runs them inside its immer recipe and undo keeps working: add, rename and move rows and columns, `setCell` (one language of a translatable cell), `deleteRows` to `trash` and `restoreRows`, `setColumnType` (converts the values: `"3,5"` → `3.5`, `"да"` → `true`, unreadable → `null`) and `setTranslatable` (plain value ↔ default-language text; turning it off keeps the default language, else the first filled one).

## Deck expansion

`expandDeck(project, deck, req)` (`packages/core/src/data/deck.ts`) lists every card in order: rows kept by `Deck.filter` (`when` or `expr`; a broken expression keeps all rows and is reported), each repeated by `countColumn` (blank = 1, 0 skips the row, anything but a whole number = 1 + problem), drawn with the row's variant from `templateColumn` (component name or id) or the deck template, then the card's own edits from `Deck.overrides`. Variants (`Component.extends`) resolve through `resolveComponent`: the base's sides with the variant's `patches` on top, chains allowed, a cycle or missing base stops. Node patches map a node id to property paths (`"style.opacity"`) and, for layers a variant or a card edit adds, moves or deletes, to structural keys (`packages/core/src/data/structure.ts`, [ADR 0011](adr/0011-structural-node-patches.md)): `$node` holds a whole added subtree, `$at: { parent, after }` places a node in a group after a sibling (`null` = first), `$deleted: true` removes a base layer. `diffPatches` compares order only among layers both trees share, so adding one layer does not mark its neighbours as moved; `withPatches` places layers until nothing more fits and puts the rest at the end of their group (or of the face when the group is gone). Problems (`noTemplate`, `noTable`, `badCount`, `unknownVariant`, `badFilter`) come back with the cards.

## Expressions

The `expr` binding and the "advanced" deck filter use [filtrex](https://github.com/cshaa/filtrex) (ADR 0010): `compileExpr` (`packages/core/src/data/expr/compile.ts`) compiles the text once (cached) into a function of the card's fields; no other JavaScript is reachable. Fields are bare ASCII names (`cost`, `row.Name`, `$index`) or `'Quoted name'` (spaces, Cyrillic); literals are numbers, `"text"`, `true`, `false`, `null`. Operators: `or`, `and`, `not` (booleans only, else the result is null), `== != < <= > >=`, `in (a, b)`, `~=` (regex), `+ - * / mod ^`, `if … then … else`; functions `contains(text, part)` (ignores case), `empty(value)` (blank), plus filtrex's `abs`, `round`, `min`, `max` and others. Comparisons and arithmetic treat both sides as numbers when both read as numbers (`"4,5"` counts), else as text; `+` then joins text. A missing field is `null`; a runtime error gives `null`; `null`, `""`, `0` and `false` are false. Syntax errors are `ExprError` with the position. The condition builder (`when`) is checked by `conditionsHold` with the same comparison rules, and `conditionsExpr` turns it into an equal expression.

## Bindings on a card

`evaluateBinding(binding, scope)` (`packages/core/src/data/bindings.ts`) gives a bound property's value on one card: `template` fills `{{field}}` and `{{t:key}}` (unknown placeholders stay), `lookup` fills its key template then reads the lookup table, `expr` evaluates (a broken one gives undefined, so the designed value stays), `when` gives true/false. In `@ttb/render-svg`, `cardContext(base, scope)` wires this into a `RenderContext`; any bound path other than `text`, `visible` and `count` (e.g. `style.fill`, `w`, `asset`) is set on a shallow copy of the node before it renders, numbers stay numbers, and a bound image may name an asset by file name.

## Content languages

- `Project.locales` lists the content languages; `defaultLocale` is the fallback.
- A `translatable` column keeps one value per language in each cell: `{ "en": "Fireball", "ru": "Огненный шар" }`. `{{Name}}` reads the current language and falls back to the default one.
- CSV: headers `Name@en`, `Name@ru` merge into one translatable column on import (a plain `Name` counts as the default language) and split back on export (`groupHeaders`, `groupCell`, `columnHeaders`).
- Short shared phrases live in the translation table (`Project.translationTable`): a key column plus one translatable text column, used as `{{t:ui.attack}}`. «+ → Таблица переводов» creates it (`ensureTranslationTable`).
- CSV import (`packages/core/src/data/csvImport.ts`): `tableFromCsv` guesses column types (number, yes/no, text); `planCsvImport` merges rows by `#id` (missing rows stay) or replaces (missing rows go to the trash), adds columns for new headers and reports counts before `applyCsvImport`, which also records `source: csv`.
- XLSX import goes the same way: the import functions take CSV text or parsed records (`CsvSource`). The web app reads a workbook with [read-excel-file](https://www.npmjs.com/package/read-excel-file), loaded only when an `.xlsx` is picked (`apps/web/src/table/tableFile.ts`); `sheetRecords` turns cells into text (dates as `YYYY-MM-DD`, with ` HH:MM` when they have a time). The import dialog picks the sheet; a new table from a workbook uses its first sheet. The source is recorded as `xlsx`.
- Google Sheet (`packages/core/src/data/googleSheet.ts`): `sheetCsvUrl` turns a "Publish to web" link or a shared edit link into its CSV address; the web app fetches it and runs a replace import with `idsByPosition` (rows without `#id` keep their ids by order), recording `source: gsheet` with `refreshedAt`. A linked table is read-only; edits go to the sheet, then Refresh.
- Translator CSV, per language (`translationCsv`, `applyTranslationCsv`): `#id`, then `Name@<default>` (source) and `Name@<target>` for each translatable column. Import writes only filled target cells of rows found by id; a plain cell value is kept as default-language text.
- Whole-project texts (`packages/core/src/data/projectTexts.ts`): `projectTexts` lists every translatable text in one place: translatable table cells (the translation table included), `text` variables and keyword reminders, each with a stable key (`cell:<table>:<row>:<column>`, `var:<name>`, `keyword:<name>`), a readable place (`Spells › Fire › Name`) and its own text per language (no fallback). `setProjectText` writes one language; `projectTextsCsv` / `applyProjectTextsCsv` export and import all of it as `key,where,<lang>…` (empty or unchanged fields are skipped, unknown keys counted).
- Variables and keyword reminders hold `Localized` values as well.
- `Project.fallbackFonts` names a font per language for scripts the chosen font lacks.
- `PrintProfile.locales` picks the export languages (default, all or a list); `{{$locale}}` goes into file names.
- `packages/core/src/locale` resolves values (`cellValue`, `translate`, `resolveLocalized`) with a `missing` flag. `projectDiagnostics` lists untranslated cells and variable/column name clashes for the warnings panel, the export dialog and the CLI; text overflow and missing assets join it in the stages that detect them.
- The preview language is editor state, not part of the document (`usePreviewLocale` in the web app, shared by all tabs; `shownLocale` falls back to the default when the project drops it). The table tab shows it with a language switch and «Без перевода: N», which filters the grid to rows missing a translation.
- Languages are edited in «⋯ → Языки…» (`addLocale`, `removeLocale`, `setDefaultLocale`, `setFallbackFont` in `packages/core/src/locale/projectLocales.ts`). Removing a language keeps the values already written in it.

## Versions and migrations

`CURRENT_SCHEMA_VERSION` in `project.ts`. Any schema change bumps it and adds an entry to `MIGRATIONS` (keyed by the version it upgrades from) plus a test with an old document. `parseProject` migrates, then validates. A document from a newer app throws `ProjectVersionError`.

## Storage

- Web: IndexedDB database `tabletop-builder`, stores `projects` (full docs), `summaries` (library list), `assets` (bytes by SHA-256), `folders` (handles of project folders on disk). Autosave ~0.4 s after each change; `navigator.storage.persist()` from the library footer.
- `.ttb` file: zip with `project.json` and `assets/<sha256>`. Import of a project whose id already exists creates a copy. Details and the planned folder format: [file-format.md](file-format.md).
- Platform-specific code lives behind `Platform` (`packages/platform`); the desktop implementation comes with the Tauri stage.
