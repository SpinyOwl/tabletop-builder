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
  /** Phrase from the translation table in the current language, written as {{t:ui.attack}} */
  z.object({ t: z.literal("translation"), key: z.string() }),
  /** Data field, project variable or system variable, written as {{name}} */
  z.object({ t: z.literal("field"), name: z.string() }),
  z.object({ t: z.literal("break") }),
]);
export type Run = z.infer<typeof RunSchema>;

export const RichTextSchema = z.array(RunSchema);
export type RichText = z.infer<typeof RichTextSchema>;

const TOKEN = /(\*\*|__|\*|_|:[a-z0-9_+-]+:|\{\{[^{}]+\}\}|\n)/gi;
const ICON = /^:[a-z0-9_+-]+:$/i;

type StyleFlag = "bold" | "italic" | "underline";
const STYLE_TOGGLES: Record<string, StyleFlag> = {
  "**": "bold",
  __: "underline",
  "*": "italic",
  _: "italic",
};

function currentStyle(flags: Record<StyleFlag, boolean>): RunStyle | undefined {
  const style: RunStyle = {};
  for (const flag of ["bold", "italic", "underline"] as const) if (flags[flag]) style[flag] = true;
  return Object.keys(style).length ? style : undefined;
}

function sameStyle(a: RunStyle | undefined, b: RunStyle | undefined): boolean {
  return (
    !!a?.bold === !!b?.bold && !!a?.italic === !!b?.italic && !!a?.underline === !!b?.underline
  );
}

/** Appends text, merging into the previous run when the style matches. */
function appendText(runs: RichText, text: string, style: RunStyle | undefined): void {
  const last = runs[runs.length - 1];
  if (last?.t === "text" && sameStyle(last.style, style)) last.text += text;
  else runs.push(style ? { t: "text", text, style } : { t: "text", text });
}

/** A non-text token as a run: line break, :icon:, {{keyword:X}}, {{t:key}} or {{field}}. */
function tokenRun(part: string): Run | undefined {
  if (part === "\n") return { t: "break" };
  if (ICON.test(part)) return { t: "icon", code: part.slice(1, -1) };
  if (!part.startsWith("{{") || !part.endsWith("}}")) return undefined;
  const inner = part.slice(2, -2).trim();
  const colon = inner.indexOf(":");
  const prefix = colon > 0 ? inner.slice(0, colon).toLowerCase() : "";
  const rest = inner.slice(colon + 1).trim();
  if (prefix === "keyword") return { t: "keyword", name: rest };
  if (prefix === "t") return { t: "translation", key: rest };
  return { t: "field", name: inner };
}

/**
 * Parses card-text markup into runs:
 * **bold**, *italic* (or _italic_), __underline__, :icon:, {{keyword:Name}}, {{t:key}}, {{field}}, newlines.
 */
export function parseRichText(markup: string): RichText {
  const runs: RichText = [];
  const flags: Record<StyleFlag, boolean> = { bold: false, italic: false, underline: false };
  for (const part of markup.split(TOKEN)) {
    if (!part) continue;
    const toggle = STYLE_TOGGLES[part];
    if (toggle) {
      flags[toggle] = !flags[toggle];
      continue;
    }
    const run = tokenRun(part);
    if (run) runs.push(run);
    else appendText(runs, part, currentStyle(flags));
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
        case "translation":
          return `{{t:${r.key}}}`;
        case "field":
          return `{{${r.name}}}`;
        case "break":
          return "\n";
      }
    })
    .join("");
}
