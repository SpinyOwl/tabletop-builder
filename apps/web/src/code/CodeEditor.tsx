import { lazy, Suspense } from "react";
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
}

// Monaco and its workers load only when a code tab opens. Unit tests run in
// jsdom, where Monaco can't lay out, so they keep the plain text area.
const MonacoEditor = lazy(() => import("./monaco/MonacoEditor"));
const USE_MONACO = import.meta.env.MODE !== "test";

function PlainEditor({ value, label, onChange }: CodeEditorProps) {
  return (
    <textarea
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
