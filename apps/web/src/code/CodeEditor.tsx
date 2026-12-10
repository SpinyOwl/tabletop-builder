import { lazy, Suspense, useEffect, useRef } from "react";
import type { FieldEntry } from "@ttb/core";
import type { CodeLanguage } from "./monaco/completions";

export interface CodeEditorProps {
  language: CodeLanguage;
  value: string;
  /** Accessible name of the editor. */
  label: string;
  /** Names completion offers inside {{…}}, :icon: and var(…). */
  catalog: readonly FieldEntry[];
  onChange: (text: string) => void;
  /** Selects this stretch, scrolled into view; a new object each time it is asked. */
  reveal?: SourceReveal | undefined;
}

/** A stretch of the source to show, such as the tag clicked in the preview (offsets). */
export interface SourceReveal {
  start: number;
  end: number;
}

// Monaco and its workers load only when a code tab opens. Unit tests run in
// jsdom, where Monaco can't lay out, so they keep the plain text area.
const MonacoEditor = lazy(() => import("./monaco/MonacoEditor"));
const USE_MONACO = import.meta.env.MODE !== "test";

function PlainEditor({ value, label, onChange, reveal }: CodeEditorProps) {
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!reveal || !area.current) return;
    area.current.focus();
    area.current.setSelectionRange(reveal.start, reveal.end);
  }, [reveal]);
  return (
    <textarea
      ref={area}
      className="code-input mono"
      aria-label={label}
      spellCheck={false}
      value={value}
      onChange={(e) => onChange(e.target.value)}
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
