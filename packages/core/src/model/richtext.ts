import { z } from "zod";
import { ColorSchema } from "./common";

export const RunStyleSchema = z.object({
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  color: ColorSchema.optional(),
});
export type RunStyle = z.infer<typeof RunStyleSchema>;

/** Rich text is a list of runs. Markup in a table cell parses into the same runs. */
export const RunSchema = z.discriminatedUnion("t", [
  z.object({ t: z.literal("text"), text: z.string(), style: RunStyleSchema.optional() }),
  /** Library icon, written as :fire: */
  z.object({ t: z.literal("icon"), code: z.string() }),
  /** Styled term from the keyword list, written as {{keyword:Haste}} */
  z.object({ t: z.literal("keyword"), name: z.string() }),
  /** Data field, project variable or system variable, written as {{name}} */
  z.object({ t: z.literal("field"), name: z.string() }),
  z.object({ t: z.literal("break") }),
]);
export type Run = z.infer<typeof RunSchema>;

export const RichTextSchema = z.array(RunSchema);
export type RichText = z.infer<typeof RichTextSchema>;

const TOKEN = /(\*\*|__|\*|_|:[a-z0-9_+-]+:|\{\{[^{}]+\}\}|\n)/gi;

/**
 * Parses card-text markup into runs:
 * **bold**, *italic* (or _italic_), __underline__, :icon:, {{keyword:Name}}, {{field}}, newlines.
 */
export function parseRichText(markup: string): RichText {
  const runs: RichText = [];
  const style: { bold: boolean; italic: boolean; underline: boolean } = {
    bold: false,
    italic: false,
    underline: false,
  };
  const pushText = (text: string) => {
    if (!text) return;
    const s: z.infer<typeof RunStyleSchema> = {};
    if (style.bold) s.bold = true;
    if (style.italic) s.italic = true;
    if (style.underline) s.underline = true;
    const last = runs[runs.length - 1];
    const sameStyle =
      last?.t === "text" &&
      !!last.style?.bold === style.bold &&
      !!last.style?.italic === style.italic &&
      !!last.style?.underline === style.underline;
    if (last?.t === "text" && sameStyle) last.text += text;
    else runs.push(Object.keys(s).length ? { t: "text", text, style: s } : { t: "text", text });
  };

  for (const part of markup.split(TOKEN)) {
    if (!part) continue;
    if (part === "**") style.bold = !style.bold;
    else if (part === "__") style.underline = !style.underline;
    else if (part === "*" || part === "_") style.italic = !style.italic;
    else if (part === "\n") runs.push({ t: "break" });
    else if (/^:[a-z0-9_+-]+:$/i.test(part)) runs.push({ t: "icon", code: part.slice(1, -1) });
    else if (part.startsWith("{{") && part.endsWith("}}")) {
      const inner = part.slice(2, -2).trim();
      if (inner.toLowerCase().startsWith("keyword:")) {
        runs.push({ t: "keyword", name: inner.slice(8).trim() });
      } else runs.push({ t: "field", name: inner });
    } else pushText(part);
  }
  return runs;
}

/** Plain text of runs, with icons and keywords in their markup form. */
export function richTextToMarkup(runs: RichText): string {
  return runs
    .map((r) => {
      switch (r.t) {
        case "text": {
          let s = r.text;
          if (r.style?.underline) s = `__${s}__`;
          if (r.style?.italic) s = `*${s}*`;
          if (r.style?.bold) s = `**${s}**`;
          return s;
        }
        case "icon":
          return `:${r.code}:`;
        case "keyword":
          return `{{keyword:${r.name}}}`;
        case "field":
          return `{{${r.name}}}`;
        case "break":
          return "\n";
      }
    })
    .join("");
}
