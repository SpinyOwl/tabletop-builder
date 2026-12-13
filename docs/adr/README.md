# Architecture decision records

Each ADR records one decision: the context, what was decided and what follows from it. ADRs are not edited after acceptance except for status; a changed decision gets a new ADR that supersedes the old one.

Statuses: **Accepted** (in force), **Accepted, planned** (decided, not implemented yet), **Superseded by NNNN**.

| ADR                                             | Decision                                                        | Status            |
| ----------------------------------------------- | --------------------------------------------------------------- | ----------------- |
| [0001](0001-record-decisions.md)                | Record architecture decisions as ADRs                           | Accepted          |
| [0002](0002-web-first-tauri-desktop.md)         | Web first, Tauri 2 desktop second, `Platform` boundary          | Accepted          |
| [0003](0003-typescript-monorepo-pure-core.md)   | TypeScript monorepo with a pure core and zod schemas            | Accepted          |
| [0004](0004-single-svg-renderer.md)             | One SVG renderer in millimetres for screen and print            | Accepted          |
| [0005](0005-local-first-storage.md)             | Local-first storage with autosave and patch-based undo          | Accepted          |
| [0006](0006-file-based-project.md)              | Project as a folder of files; `.ttb` = zip of that folder       | Accepted, planned |
| [0007](0007-content-languages-and-variables.md) | Content languages and variable lookup                           | Accepted          |
| [0008](0008-cloudflare-pages-direct-upload.md)  | Deploy to Cloudflare Pages by direct upload from CI             | Accepted          |
| [0009](0009-small-pull-requests.md)             | Small pull requests enforced in CI                              | Accepted          |
| [0010](0010-filtrex-expressions.md)             | Expressions use the filtrex library                             | Accepted          |
| [0011](0011-structural-node-patches.md)         | Layers added in variants and card edits live in node patches    | Accepted          |
| [0012](0012-html-card-templates.md)             | HTML/CSS templates drawn by Takumi into the SVG pipeline        | Accepted          |
| [0013](0013-moving-parts.md)                    | Moving parts: parts in the face tree, joints counted in steps   | Accepted          |
| [0014](0014-map-grids-and-tracks.md)            | Map cells live in the grid node; tracks are a node type         | Accepted          |
| [0015](0015-kindless-templates.md)              | One kind of template; the tree in four sections                 | Accepted          |
| [0016](0016-editable-template-shapes.md)        | Editable template shapes: point contours, Clipper2, paper.js    | Accepted          |
| [0017](0017-physical-layers.md)                 | Physical layers: face groups, holes per piece, PDF per material | Accepted          |

## Template

```markdown
# NNNN. Title

- Status: Accepted
- Date: YYYY-MM-DD

## Context

## Decision

## Consequences
```
