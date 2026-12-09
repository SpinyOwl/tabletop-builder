# 0004. One SVG renderer in millimetres for screen and print

- Status: Accepted
- Date: 2026-12-09

## Context

Separate renderers for the canvas, thumbnails and print drift apart, and what the user sees stops matching what gets printed.

## Decision

`packages/render-svg` is the only renderer. It turns a component face into SVG whose user units are millimetres. The editor canvas, previews and export all use its output; the editor draws selection and handles as a separate overlay. PDF export will convert this SVG (jsPDF + svg2pdf.js are the proposed tools).

## Consequences

- Rendering features (text layout, icons, effects) are written once and tested in Node.
- Effects that SVG-to-PDF cannot express are rasterised per node at export (`Node.effects`).
