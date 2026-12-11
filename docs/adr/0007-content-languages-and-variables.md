# 0007. Content languages and variable lookup

- Status: Accepted
- Date: 2026-12-09

## Context

Games are published in several languages, and the same text appears on many cards. Card text needs values from the data row, from per-card edits and from project-wide settings.

## Decision

- `Project.locales` lists content languages; `defaultLocale` is the fallback. Translatable table columns hold one value per language; CSV uses `Name@ru` / `Name@en` headers. Shared captions are text variables with a value per language, used as `{{name}}` (until schema v7 a translation table served them as `{{t:key}}`; the v7 migration turns its rows into variables). Rendering takes a locale and falls back to the default with a warning.
- Per-language fallback fonts cover scripts a font lacks.
- `{{x}}` resolves in order: this card's override → row column → project variable. System variables start with `$` (`$index`, `$copy`, `$total`, `$date`, `$locale`). `{{row.x}}` and `{{project.x}}` are explicit. The editor warns on a name clash.
- Core diagnostics (untranslated text, overflow, missing assets, name clashes) run before export and in the CLI.
- Print profiles choose the export languages; `{{$locale}}` goes into file names.

## Consequences

- The schema has held these fields since stage 1; the UI comes in stage 3 and export in stage 4.
- Content languages are independent of the UI language (Russian/English).
