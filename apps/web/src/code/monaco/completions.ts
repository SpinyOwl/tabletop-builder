import type { FieldEntry, FieldKind } from "@ttb/core";
import type { Monaco } from "./monaco";
import type { editor, languages, Position } from "monaco-editor/editor/editor.api";

/** What the cursor is inside, and which names fit there. */
interface Slot {
  /** Typed part of the name, replaced by the completion. */
  typed: string;
  kinds: readonly FieldKind[];
  /** Text after the name, closing the slot. */
  close: string;
}

const KEYWORD = "keyword:";

function htmlSlot(before: string): Slot | undefined {
  const field = /\{\{\s*([^{}\s]*)$/.exec(before);
  if (field) {
    const typed = field[1]!;
    return typed.startsWith(KEYWORD)
      ? { typed: typed.slice(KEYWORD.length), kinds: ["keyword"], close: "}}" }
      : { typed, kinds: ["column", "variable", "system"], close: "}}" };
  }
  const icon = /(?:^|[\s>]):([a-z0-9_+-]*)$/i.exec(before);
  return icon ? { typed: icon[1]!, kinds: ["icon"], close: ":" } : undefined;
}

function cssSlot(before: string): Slot | undefined {
  const cssVar = /var\(\s*(-{0,2}[\w-]*)$/.exec(before);
  return cssVar ? { typed: cssVar[1]!, kinds: ["cssVar"], close: "" } : undefined;
}

const SLOTS = { html: htmlSlot, css: cssSlot } as const;
export type CodeLanguage = keyof typeof SLOTS;

/** The completion slot the text before the cursor ends in, if any. */
export function findSlot(language: CodeLanguage, before: string): Slot | undefined {
  return SLOTS[language](before);
}

let catalog: readonly FieldEntry[] = [];

/** Names the completion offers: the open project's fields. */
export function setCatalog(entries: readonly FieldEntry[]): void {
  catalog = entries;
}

function suggest(
  monaco: Monaco,
  slot: Slot,
  model: editor.ITextModel,
  position: Position,
): languages.CompletionList {
  const after = model.getLineContent(position.lineNumber).slice(position.column - 1);
  const close = after.startsWith(slot.close) ? "" : slot.close;
  const range = new monaco.Range(
    position.lineNumber,
    position.column - slot.typed.length,
    position.lineNumber,
    position.column,
  );
  const kind = monaco.languages.CompletionItemKind;
  return {
    suggestions: catalog
      .filter((e) => slot.kinds.includes(e.kind))
      .map((e) => ({
        label: { label: e.name, description: e.detail },
        kind: e.kind === "system" ? kind.Constant : e.kind === "icon" ? kind.Color : kind.Field,
        insertText: e.name + close,
        range,
      })),
  };
}

/** Registers the field completion for HTML and CSS once per page. */
export function registerCompletions(monaco: Monaco): void {
  for (const language of Object.keys(SLOTS) as CodeLanguage[]) {
    monaco.languages.registerCompletionItemProvider(language, {
      triggerCharacters: ["{", ":", "-", "("],
      provideCompletionItems(model, position) {
        const line = model.getLineContent(position.lineNumber);
        const slot = findSlot(language, line.slice(0, position.column - 1));
        return slot ? suggest(monaco, slot, model, position) : { suggestions: [] };
      },
    });
  }
}
