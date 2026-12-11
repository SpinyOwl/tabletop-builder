# File format

## `.ttb`

A `.ttb` file is a zip archive (`application/vnd.tabletop-builder+zip`) of exactly the [project folder](#project-folder), written by `packProject` and read by `unpackProject` in `packages/core/src/file/ttb.ts`.

- Images and fonts are stored without compression; JSON and CSV use deflate level 6.
- Reading: `project.json` is required, otherwise the file is rejected. A zip whose files sit in one top folder (`My game/project.json`, as made by zipping the folder) is read the same way.
- Legacy files (before the folder format): `project.json` holds the whole document and assets are `assets/<sha256>`. They are recognised by the `components` list inside `project.json` and still open.
- The document goes through `parseProject` (migrate to the current version, then validate). A file written by a newer app (`schemaVersion` above `CURRENT_SCHEMA_VERSION`) throws `ProjectVersionError`.
- Assets listed but absent are reported as `missing`; the project still opens. On import the app also checks every asset against its SHA-256 (`corruptAssets`); a damaged one is skipped and reported as missing.
- Importing a project whose `id` already exists in the library creates a copy with a new id and the name `<name> (2)`.
- File name on export: `safeFileName(project.name)` plus `.ttb`.
- The desktop app registers the `.ttb` extension. Opening one there unpacks it into a project folder (next to the file by default, never into a folder that already holds files) and opens that folder; the `.ttb` itself stays unchanged.
- The app records itself as `generator` (`Tabletop Builder` and the app version).

## Project folder

In the web app a project kept in a folder still has a working copy in IndexedDB that is written back on every autosave (see [architecture](architecture.md#state-and-editing)). Decided in [ADR 0006](adr/0006-file-based-project.md). The project is a folder of plain files, friendly to git and diff. `.ttb` stays only for sharing and becomes a zip of exactly the same folder.

`writeProjectFolder(project, assets, generator)` and `readProjectFolder(files)` in `packages/core/src/file/folder.ts` convert between a `Project` and a map of relative path → bytes (`ProjectFiles`). Platform code reads and writes the map to disk.

```text
My game/
├── project.json              # manifest: schemaVersion, generator, id, name, dates, locales, folders, …
├── templates/<name>.json     # one Template each
├── decks/<name>.json         # one Deck each
├── tables/<name>.json        # Table without rows (columns, key, source, trash)
├── tables/<name>.csv         # rows
├── print-profiles/<name>.json
├── markup/<name>.html        # one Markup each (HTML template)
├── styles/<name>.css         # one Stylesheet each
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
- Markups and stylesheets are plain `.html`/`.css` files. Their first line is a comment with the fields other than name and text: `<!-- ttb {"id":"…","folder":"…"} -->` or `/* ttb {"id":"…"} */`. A file without that line (added by hand) is read with a new id.
- Assets keep their original file names; `assets.json` maps each to its SHA-256 `id`. An asset listed there but absent is reported as `missing`.
- The assembled document goes through `parseProject`, so migrations and validation work the same as for a single JSON document.
- Folders written before schema 9 keep templates in `components/`; they are still read (with the old `components` key) and the next save moves them to `templates/`.
- The Files view in the app (`projectFileIndex` in `packages/core/src/file/folderIndex.ts`) lists these files with the same names, each mapped to the resource it holds; «Открыть как текст» (or Ctrl+U on an editor tab) shows a file's text as it is saved.
- Later: open a project folder straight from a git repository.

### Table CSV

RFC 4180: comma separated, CRLF line ends, fields quoted only when needed; reading also accepts LF and a BOM.

- First column `#id` holds row ids. A row with an empty id gets a new one on reading, so rows can be added in a spreadsheet.
- Then one header per column, in column order. A translatable column becomes one header per project language: `Name@ru`, `Name@en`.
- Headers are matched to columns by name; unknown headers are ignored.
- Empty field = unset cell. `number` and `bool` columns read back as numbers and `true`/`false`; text that does not parse stays text.
- Deleted rows (`trash`) stay in the table JSON.
