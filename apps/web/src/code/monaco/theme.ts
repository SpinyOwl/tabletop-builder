import type { Monaco } from "./monaco";

export type EditorTheme = "ttb-light" | "ttb-dark";

/** A design token as #rrggbb, which is what Monaco's theme colors take. */
function tokenColor(name: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return "#000000";
  ctx.fillStyle = color;
  return ctx.fillStyle;
}

/** The app's current theme, as set on <html> by the theme switch. */
export function currentTheme(): EditorTheme {
  return document.documentElement.dataset.theme === "dark" ? "ttb-dark" : "ttb-light";
}

/** Defines the editor theme matching the app's tokens and applies it. */
export function applyTheme(monaco: Monaco): void {
  const theme = currentTheme();
  monaco.editor.defineTheme(theme, {
    base: theme === "ttb-dark" ? "vs-dark" : "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": tokenColor("--bg-content"),
      "editor.foreground": tokenColor("--fg"),
      "editorLineNumber.foreground": tokenColor("--fg-muted"),
      "editorCursor.foreground": tokenColor("--accent"),
      "editorWidget.border": tokenColor("--border"),
    },
  });
  monaco.editor.setTheme(theme);
}

/** Calls back whenever the app's theme switches. */
export function watchTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
