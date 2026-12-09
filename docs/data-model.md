# Data model

Source of truth: zod schemas in `packages/core/src/model`. Types come from them; every document is validated on load.

| Entity         | File           | Notes                                                                                                                                                                                    |
| -------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Project`      | `project.ts`   | `schemaVersion`, components, decks, tables, `variables`, icons, keywords, assets, fonts, print profiles, `locales` + `defaultLocale`, `translationTable`.                                |
| `Component`    | `component.ts` | `kind` (card, character, board, token, sheet, box), size/radius/bleed/safe in mm, `face`/`back` groups, `extends` + `patches` for variants, `parts` and `joints` (rotate, slide).        |
| `Node`         | `node.ts`      | group, rect, ellipse, path, text, image, gear, grid, `repeat`, dieline. Shared: transform, mask (`alpha`/`subtract`), `effects`, `export` flags (print, digital, guide, lowInk), `bind`. |
| `RichText`     | `richtext.ts`  | Runs: text with style, `:icon:`, `{{keyword:X}}`, `{{t:key}}` (translation), `{{field}}`, break. `parseRichText` turns cell markup into runs.                                            |
| `Binding`      | `binding.ts`   | `template` (`{{name}}`), `lookup` (lookup table by key), `expr` (advanced), `when` (condition builder).                                                                                  |
| `Table`        | `data.ts`      | Typed columns, rows, optional `key` (lookup table), `source` (local, csv, xlsx, Google Sheet link), `trash`.                                                                             |
| `Deck`         | `data.ts`      | Template × table; `templateColumn`, `countColumn`, `filter`, `overrides` (row → node → patch).                                                                                           |
| `PrintProfile` | `print.ts`     | Paper, margins, gap, bleed, marks, duplex with offset, variant (full, lowInk, bw), RGB/CMYK, DPI, `locales` (default, all or a list), file name pattern.                                 |
| `Asset`        | `project.ts`   | Image or font addressed by SHA-256.                                                                                                                                                      |

Variable lookup for `{{x}}`: this card's override → row column → project variable. System variables start with `$` (`$index`, `$copy`, `$total`, `$date`). `{{row.x}}` and `{{project.x}}` are explicit.

## Content languages

- `Project.locales` lists the content languages; `defaultLocale` is the fallback.
- Translatable columns are named `Name@en`, `Name@ru`. `{{Name}}` reads the column of the current language, then `Name@<default>`, then a plain `Name` column.
- Short shared phrases live in the translation table (`Project.translationTable`): a key column plus one column per language code, used as `{{t:ui.attack}}`.
- Variables and keyword reminders hold `Localized` values (`"Ashes"` or `{ "en": "Ashes", "ru": "Пепел" }`).
- `PrintProfile.locales` picks the export languages; `{{$locale}}` goes into file names.
- `packages/core/src/locale` resolves values (`cellValue`, `translate`, `resolveLocalized`) with a `missing` flag, and `untranslatedCells` lists gaps for the warnings panel. Text overflow per language is reported by the renderer's text layout.
- The preview language is editor state, not part of the document.

## Versions and migrations

`CURRENT_SCHEMA_VERSION` in `project.ts`. Any schema change bumps it and adds an entry to `MIGRATIONS` (keyed by the version it upgrades from) plus a test with an old document. `parseProject` migrates, then validates. A document from a newer app throws `ProjectVersionError`.

## Storage

- Web: IndexedDB database `tabletop-builder`, stores `projects` (full docs), `summaries` (library list), `assets` (bytes by SHA-256). Autosave ~0.4 s after each change; `navigator.storage.persist()` from the footer.
- `.ttb` file: zip with `project.json` and `assets/<sha256>`. Import of a project whose id already exists creates a copy.
- Platform-specific code lives behind `Platform` (`packages/platform`); the desktop implementation comes with the Tauri stage.
