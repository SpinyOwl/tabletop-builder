import { useEffect, useRef } from "react";
import type { editor } from "monaco-editor/editor/editor.api";
import type { CodeEditorProps } from "../CodeEditor";
import type { CodeMarker } from "../codeMarkers";
import { monaco } from "./monaco";
import { registerCompletions, setCatalog } from "./completions";
import { registerJson } from "./jsonLanguage";
import { registerLinks, setModelLinks } from "./links";
import { applyTheme, currentTheme, watchTheme } from "./theme";

registerCompletions(monaco);
registerJson(monaco);
registerLinks(monaco);
// Monaco's cursor undo takes Ctrl+U, which switches a tab to its file text (source.toggle).
monaco.editor.addKeybindingRule({
  keybinding: monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyU,
  command: "-cursorUndo",
});

const MARKER_OWNER = "ttb";
const NO_MARKERS: readonly CodeMarker[] = [];

/** A problem as a Monaco marker: a warning squiggle with its message on hover. */
const toMarker = (model: editor.ITextModel) => (marker: CodeMarker) => {
  const start = model.getPositionAt(marker.start);
  const end = model.getPositionAt(marker.end);
  return {
    severity: monaco.MarkerSeverity.Warning,
    message: marker.message,
    startLineNumber: start.lineNumber,
    startColumn: start.column,
    endLineNumber: end.lineNumber,
    endColumn: end.column,
  };
};

/** Monaco on a model of its own; the source text stays owned by the project. */
export default function MonacoEditor({
  language,
  value,
  label,
  catalog,
  onChange,
  reveal,
  markers = NO_MARKERS,
  links,
  wrap = true,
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
      // Long lines wrap at the pane's edge, so the source never scrolls sideways.
      wordWrap: wrap ? "on" : "off",
      wrappingIndent: "indent",
      fixedOverflowWidgets: true,
      readOnly: !onChange,
    });
    instance.current = ed;
    const sub = ed.onDidChangeModelContent(() => changed.current?.(ed.getValue()));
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

  // Before the value effect: the new text's links must be in place when Monaco asks for them.
  useEffect(() => {
    const ed = instance.current;
    const model = ed?.getModel();
    if (!ed || !model) return;
    setModelLinks(model, links);
    // Monaco asks for links again only on a text change; the project can change
    // what an unchanged text links to, so turning links off and on asks now.
    ed.updateOptions({ links: false });
    ed.updateOptions({ links: true });
  }, [links]);

  useEffect(() => {
    const ed = instance.current;
    if (ed && ed.getValue() !== value) ed.setValue(value);
  }, [value]);

  useEffect(() => {
    if (catalog) setCatalog(catalog);
  }, [catalog]);

  useEffect(() => instance.current?.updateOptions({ wordWrap: wrap ? "on" : "off" }), [wrap]);

  // Set again only when they change, as setting them closes an open hover.
  const markersKey = JSON.stringify(markers);
  useEffect(() => {
    const model = instance.current?.getModel();
    const list = JSON.parse(markersKey) as CodeMarker[];
    if (model) monaco.editor.setModelMarkers(model, MARKER_OWNER, list.map(toMarker(model)));
  }, [markersKey]);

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
