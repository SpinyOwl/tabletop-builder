import { lazy, Suspense, useEffect, useRef } from "react";
import type { FieldEntry } from "@ttb/core";
import type { CodeMarker, SourceRange } from "./codeMarkers";
import type { CodeLanguage } from "./monaco/completions";

/** Stretches of the text that Ctrl+Click follows (Monaco only), and where they lead. */
export interface CodeLinks {
  items: readonly (SourceRange & { target: string })[];
  /** Shown on hover, before Monaco's own "(ctrl + click)". */
  title: string;
  open(target: string): void;
}

export interface CodeEditorProps {
  /** Completion works in HTML and CSS; JSON and plain text are only highlighted. */
  language: CodeLanguage | "json" | "plaintext";
  value: string;
  /** Accessible name of the editor. */
  label: string;
  /** Names completion offers inside {{…}}, :icon: and var(…). */
  catalog?: readonly FieldEntry[] | undefined;
  /** Left out, the text is read-only. */
  onChange?: ((text: string) => void) | undefined;
  /** Selects this stretch, scrolled into view; a new object each time it is asked. */
  reveal?: SourceRange | undefined;
  /** Problems to underline, with their messages on hover (Monaco only). */
  markers?: readonly CodeMarker[] | undefined;
  /** Links in the text, followed with Ctrl+Click (JSON only). */
  links?: CodeLinks | undefined;
  /** Long lines wrap at the pane's edge instead of scrolling sideways (default on). */
  wrap?: boolean | undefined;
}

// Monaco and its workers load only when a code tab opens. Unit tests run in
// jsdom, where Monaco can't lay out, so they keep the plain text area.
const MonacoEditor = lazy(() => import("./monaco/MonacoEditor"));
const USE_MONACO = import.meta.env.MODE !== "test";

function PlainEditor({ value, label, onChange, reveal, wrap = true }: CodeEditorProps) {
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!reveal || !area.current) return;
    area.current.focus();
    area.current.setSelectionRange(reveal.start, reveal.end);
  }, [reveal]);
  return (
    <textarea
      ref={area}
      className={wrap ? "code-input mono" : "code-input mono nowrap"}
      aria-label={label}
      spellCheck={false}
      readOnly={!onChange}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    />
  );
}

/** Source code editor: a text area until Monaco has loaded. */
export function CodeEditor(props: CodeEditorProps) {
  const plain = <PlainEditor {...props} />;
  if (!USE_MONACO) return plain;
  return (
    <Suspense fallback={plain}>
      <MonacoEditor {...props} />
    </Suspense>
  );
}
