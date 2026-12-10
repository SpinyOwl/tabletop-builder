# 0006. Project as a folder of files; `.ttb` = zip of that folder

- Status: Accepted, implemented on the web (Chromium) and on the desktop, where a linked project lives only in its folder
- Date: 2026-12-09

## Context

A single `project.json` is hard to diff, merge and keep in git, and binary assets named by hash are unreadable for people.

## Decision

- The primary storage of a project is a folder of plain files, one JSON per resource (components, decks, tables, print profiles) plus shared files (variables, icons, keywords, fonts, assets list). Table rows are CSV.
- Files are named by the resource name, not id; the id stays inside the file and references use ids. Renaming in the app renames the file; clashes get ` (2)`.
- Assets keep their original names; their SHA-256 is recorded and verified on import.
- `project.json` is a manifest with `schemaVersion` and `generator`.
- `.ttb` is only for sharing and is a zip of exactly the same folder layout.
- Migrations work on the whole folder.

The starting layout is in [file-format.md](../file-format.md).

## Consequences

- The current `.ttb` (one `project.json` + `assets/<sha256>`) becomes an old format that import still reads and migrates.
- The resource tree folders (`Project.folders`) and the on-disk layout must stay consistent.
- Later: open a project folder from a git repository; desktop edits the folder in place.
