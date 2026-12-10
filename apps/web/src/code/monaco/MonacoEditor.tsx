import { useEffect, useRef } from "react";
import type { editor } from "monaco-editor/editor/editor.api";
import type { CodeEditorProps } from "../CodeEditor";
import { monaco } from "./monaco";
import { registerCompletions, setCatalog } from "./completions";
import { applyTheme, currentTheme, watchTheme } from "./theme";

registerCompletions(monaco);

/** Monaco on a model of its own; the source text stays owned by the project. */
export default function MonacoEditor({
  language,
  value,
  label,
  catalog,
  onChange,
  reveal,
}: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<editor.IStandaloneCodeEditor>(null);
  const changed = useRef(onChange);
  useEffect(() => {
    changed.current = onChange;
  }, [onChange]);

  useEffect(() => {
    applyTheme(monaco);
    const ed = monaco.editor.create(host.current!, {
      value,
      language,
      ariaLabel: label,
      theme: currentTheme(),
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: 13,
      tabSize: 2,
      scrollBeyondLastLine: false,
      fixedOverflowWidgets: true,
    });
    instance.current = ed;
    const sub = ed.onDidChangeModelContent(() => changed.current(ed.getValue()));
    const unwatch = watchTheme(() => applyTheme(monaco));
    return () => {
      unwatch();
      sub.dispose();
      ed.getModel()?.dispose();
      ed.dispose();
    };
    // Created once per tab; later values arrive through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    const ed = instance.current;
    if (ed && ed.getValue() !== value) ed.setValue(value);
  }, [value]);

  useEffect(() => setCatalog(catalog), [catalog]);

  useEffect(() => {
    const ed = instance.current;
    const model = ed?.getModel();
    if (!ed || !model || !reveal) return;
    const start = model.getPositionAt(reveal.start);
    const end = model.getPositionAt(reveal.end);
    ed.setSelection(monaco.Selection.fromPositions(start, end));
    ed.revealPositionInCenter(start);
    ed.focus();
  }, [reveal]);

  return <div ref={host} className="code-monaco" data-testid="monaco" />;
}
