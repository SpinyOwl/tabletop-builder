# 0005. Local-first storage with autosave and patch-based undo

- Status: Accepted
- Date: 2026-12-09

## Context

The app has no server and no accounts. Users must not lose work, and editing needs reliable undo.

## Decision

- Projects are stored locally: in the browser, IndexedDB (`projects`, `summaries`, content-addressed `assets`).
- Autosave writes the open project 400 ms after the last change; there is no Save button. The footer offers `navigator.storage.persist()`.
- All edits go through the project store as immer recipes. Recorded patches and inverse patches give undo/redo and can later drive collaboration.
- Assets are addressed by the SHA-256 of their bytes and shared between projects.

## Consequences

- Sharing and backup go through files (`.ttb`, later project folders, see [0006](0006-file-based-project.md)).
- Code must never mutate the project outside the store.
