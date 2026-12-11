# 0016. Editable template shapes: contours of points, Clipper2 offsets, paper.js booleans

- Status: Accepted
- Date: 2026-12-11

## Context

A template could carry a custom outline only as SVG path data set in code, with no way to draw or edit it, and the bleed and safe area ignored it (the bleed was not offset, the safe area was always a rectangle). People need tokens, standees and odd-shaped cards cut along their own outline, drawn in the app.

## Decision

- The custom shape is stored as contours of points with handles, a point type, a corner radius and a document-wide mirror; path data is derived. Points are what the editor edits, so they are what the file keeps.
- The trim box is the shape's bounds; editing the shape refits the box and moves the art with it.
- Offsets (bleed, safe area) use Clipper2 (`clipper2-ts`, BSL-1.0, about 30 KB gzip) in `packages/core` on flattened curves: miter joins with limit 2 outwards, round joins inwards.
- Boolean operations keep curves, so they use paper.js (MIT) in the web app, in a lazy chunk (about 73 KB gzip) loaded on first use.
- The shape is edited in its own mode of the template tab («Форма»), with its own tools, structure list and properties.

## Consequences

- Schema 10 migrates `path` shapes to contours (unreadable path data falls back to a rectangle).
- `outlinePath` stays the single source for clip, cut, bleed and safe area, so print, export and the canvas agree.
- A mirror needs every contour to cross its axis; other shapes are edited without one.
- The back of an asymmetric outline is not mirrored in duplex printing yet; a check warns about it.
