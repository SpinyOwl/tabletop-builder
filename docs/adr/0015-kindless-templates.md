# 0015. One kind of template; the tree in four sections

- Status: Accepted
- Date: 2026-12-11

## Context

Cards, character sheets, tokens, boards and boxes were one `Component` type with a `kind` field. The kind mostly picked labels and a few rules (which backs fit, what the print counter said, which decks a token set could use), while what a piece really is came from its size, outline and content: a hero card with a dial, a token that is a round card, a character sheet that is a large card. The tree grouped by kind, so the same thing could sit in different places. The word "template" meant only a deck's role, and the tree mixed what is drawn, the data it is filled from, what is built and how it prints.

## Decision

- One `Template` type without a kind. `templateTraits` reads a shape (portrait, landscape, round, hex, outline) and features (html, grid, track, dial, slider, fold) from the content; the tree shows them as icons, badges and a size. The kind survives only as a preset in «Новый шаблон».
- Rules that used the kind use the content instead: a shared back must match outline and size (area at most 2× apart), print counts say «детали», decks and exports accept any template (same size first).
- Rename `Component` to `Template` in code and in the project folder (`templates/`), in one mechanical PR (CI's size gate skips a PR labelled `rename`).
- The tree's top rows are four sections: Шаблоны, Данные, Сборка (decks), Печать (print profiles). Each shows its main category inline and the rest as rows; the overview and Ctrl+K follow the same split. A Files view shows the project as its folder on disk.

## Consequences

- Schema 8 drops `kind`; schema 9 renames `components` to `templates` (document key and folder category). Folders with a `components/` directory still open and move on the next save.
- The print page's tiled-board guide is called «Компоновка», since «Сборка» is now a section.
- Code that needs a kind-like decision asks `templateTraits` or the template's size, never a stored label.
