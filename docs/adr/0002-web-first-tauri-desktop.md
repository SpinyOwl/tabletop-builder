# 0002. Web first, Tauri 2 desktop second, `Platform` boundary

- Status: Accepted
- Date: 2026-12-09

## Context

The tool must work with nothing to install, but print work benefits from desktop features: system fonts, folders on disk, file watching, CMYK via external tools, a CLI.

## Decision

- The web app is the primary target.
- A Tauri 2 desktop app is the second target and is laid in from the start: `apps/desktop` builds in CI from day one.
- Everything platform-specific (storage, files and watching, fonts including system ones, dialogs) goes behind the `Platform` interface in `packages/platform`. Features check `Platform.capabilities` instead of the runtime kind.

## Consequences

- Core, renderer, export and editor code are shared without changes between web and desktop.
- The desktop `Platform` implementation lands in the desktop stage; until then the shell runs the web implementation.
- Every new browser or OS call needs an interface method and a memory implementation for tests.
