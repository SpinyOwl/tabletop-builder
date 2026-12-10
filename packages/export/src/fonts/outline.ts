import type { Font, PathCommand } from "./fontkit";
import { num, type FontSpec, type TextMeasurer, type TextOutliner } from "@ttb/render-svg";
import type { FontLibrary } from "./library";

/** A stretch of text drawn with one font. */
interface Segment {
  font: Font;
  text: string;
}

/** Splits text where the font that has the glyph changes; undefined if some glyph has none. */
function segments(library: FontLibrary, text: string, spec: FontSpec): Segment[] | undefined {
  const out: Segment[] = [];
  for (const ch of text) {
    const font = library.fontFor(spec, ch.codePointAt(0)!);
    if (!font) return undefined;
    const last = out[out.length - 1];
    if (last?.font === font) last.text += ch;
    else out.push({ font, text: ch });
  }
  return out;
}

/** One glyph's commands in mm: scaled from font units, y flipped, moved to (x, y). */
function commandsToPath(commands: PathCommand[], scale: number, x: number, y: number): string {
  const point = (args: number[]) =>
    args.map((v, i) => (i % 2 === 0 ? num(x + v * scale) : num(y - v * scale))).join(" ");
  const letter = {
    moveTo: "M",
    lineTo: "L",
    quadraticCurveTo: "Q",
    bezierCurveTo: "C",
    closePath: "Z",
  };
  return commands.map((c) => letter[c.command] + (c.args.length ? point(c.args) : "")).join("");
}

interface Laid {
  d: string;
  width: number;
}

function layRun(
  library: FontLibrary,
  text: string,
  spec: FontSpec,
  spacing: number,
): Laid | undefined {
  const parts = segments(library, text, spec);
  if (!parts) return undefined;
  let x = 0;
  let d = "";
  for (const { font, text: part } of parts) {
    const scale = spec.size / font.unitsPerEm;
    const run = font.layout(part);
    run.glyphs.forEach((glyph, i) => {
      const pos = run.positions[i]!;
      d += commandsToPath(
        glyph.path.commands,
        scale,
        x + pos.xOffset * scale,
        -pos.yOffset * scale,
      );
      x += pos.xAdvance * scale + spacing;
    });
  }
  return { d, width: x };
}

/** Text outliner for exports: kerned glyph outlines from the library's fonts. */
export function libraryOutliner(library: FontLibrary): TextOutliner {
  return (text, spec, spacing) => layRun(library, text, spec, spacing)?.d;
}

/**
 * Measurer that agrees with the outlines, so line breaks in a file match
 * the curves drawn; falls back to `fallback` for text no font covers.
 */
export function libraryMeasure(library: FontLibrary, fallback: TextMeasurer): TextMeasurer {
  return (text, spec) => layRun(library, text, spec, 0)?.width ?? fallback(text, spec);
}
