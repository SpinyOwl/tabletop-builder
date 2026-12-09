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

## Planned: file-based project (stage after the UI review)

Decided in [ADR 0006](adr/0006-file-based-project.md); not implemented yet. The project becomes a folder of plain files, friendly to git and diff. `.ttb` stays only for sharing and is a zip of exactly the same folder.

Starting layout (details settle in the implementing PRs):

```text
My game/
├── project.json              # manifest: schemaVersion, generator, id, name, locales, folders, settings
├── components/<name>.json
├── decks/<name>.json
├── tables/<name>.json        # columns and settings
├── tables/<name>.csv         # rows; translatable columns as Name@ru, Name@en
├── print-profiles/<name>.json
├── variables.json
├── icons.json
├── keywords.json
├── fonts.json
├── assets.json               # asset list with SHA-256, size, kind
└── assets/<original name>
```

Rules:

- Files are named by the resource name, sanitized for file systems; a clash gets ` (2)`. Renaming a resource in the app renames its file.
- Each file keeps the resource `id` inside; references between resources use ids, never file names.
- Assets keep their original file names; their SHA-256 is recorded in `assets.json` and verified on import.
- `project.json` records the `generator` (app name and version) that wrote the folder.
- Migrations work on the whole folder, not on a single JSON document.
- Later: open a project folder straight from a git repository.
