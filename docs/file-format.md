# File format

## `.ttb` today (schema version 2)

A `.ttb` file is a zip archive (`application/vnd.tabletop-builder+zip`), written by `packProject` and read by `unpackProject` in `packages/core/src/file/ttb.ts`.

```text
my-game.ttb
├── project.json        # the whole Project document, pretty-printed JSON
└── assets/
    └── <sha256>        # bytes of each image or font, no extension
```

- `project.json` holds the full `Project` (see [data-model.md](data-model.md)), including `schemaVersion`.
- Asset files are named by the lowercase hex SHA-256 of their bytes (`sha256Hex`), which is also `Asset.id`. They are stored without compression; `project.json` uses deflate level 6.
- Reading: `project.json` is required, otherwise the file is rejected. The document goes through `parseProject` (migrate to the current version, then validate). Assets listed in `project.assets` but absent in the zip are reported as `missing`; the project still opens.
- A file written by a newer app (`schemaVersion` above `CURRENT_SCHEMA_VERSION`) throws `ProjectVersionError`.
- Importing a project whose `id` already exists in the library creates a copy with a new id and the name `<name> (2)`.
- File name on export: the project name with `\ / : * ? " < > |` replaced by `_`, plus `.ttb`.

## Project folder (core done; the app still stores projects in IndexedDB)

Decided in [ADR 0006](adr/0006-file-based-project.md). The project is a folder of plain files, friendly to git and diff. `.ttb` stays only for sharing and becomes a zip of exactly the same folder.

`writeProjectFolder(project, assets, generator)` and `readProjectFolder(files)` in `packages/core/src/file/folder.ts` convert between a `Project` and a map of relative path → bytes (`ProjectFiles`). Platform code reads and writes the map to disk.

```text
My game/
├── project.json              # manifest: schemaVersion, generator, id, name, dates, locales, folders, …
├── components/<name>.json    # one Component each
├── decks/<name>.json         # one Deck each
├── tables/<name>.json        # Table without rows (columns, key, source, trash)
├── tables/<name>.csv         # rows
├── print-profiles/<name>.json
├── variables.json            # Project.variables
├── icons.json
├── keywords.json
├── fonts.json
├── assets.json               # Asset list, each with its `file` name in assets/
└── assets/<original name>
```

Rules:

- `project.json` holds every `Project` field except the resource lists, plus `generator` (`{ name, version }` of the app that wrote the folder).
- Files are named by the resource name (`safeFileName`: `\ / : * ? " < > |` and control characters → `_`, trailing dots and spaces dropped; empty → the id). A clash within one folder, ignoring case, gets ` (2)`, ` (3)`… Renaming a resource in the app renames its file.
- Each file keeps the resource `id` inside; references between resources use ids, never file names.
- On reading, resources of one folder come in file-name order. Files the app does not know (`.git`, notes) are ignored.
- JSON is pretty-printed with two spaces and a final newline.
- Assets keep their original file names; `assets.json` maps each to its SHA-256 `id`. An asset listed there but absent is reported as `missing`.
- The assembled document goes through `parseProject`, so migrations and validation work the same as for a single JSON document.
- Later: open a project folder straight from a git repository.

### Table CSV

RFC 4180: comma separated, CRLF line ends, fields quoted only when needed; reading also accepts LF and a BOM.

- First column `#id` holds row ids. A row with an empty id gets a new one on reading, so rows can be added in a spreadsheet.
- Then one header per column, in column order. A translatable column becomes one header per project language: `Name@ru`, `Name@en`.
- Headers are matched to columns by name; unknown headers are ignored.
- Empty field = unset cell. `number` and `bool` columns read back as numbers and `true`/`false`; text that does not parse stays text.
- Deleted rows (`trash`) stay in the table JSON.
