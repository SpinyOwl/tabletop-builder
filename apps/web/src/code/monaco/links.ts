import type { editor, languages } from "monaco-editor/editor/editor.api";
import type { CodeLinks } from "../CodeEditor";
import type { Monaco } from "./monaco";

/** URI scheme of links that open another tab of the project. */
const SCHEME = "ttb-tab";

// Each editor owns its model; its links and their handler are looked up by model.
const linksOf = new WeakMap<editor.ITextModel, CodeLinks>();

/** Gives a model the links Ctrl+Click follows; undefined removes them. */
export function setModelLinks(model: editor.ITextModel, links: CodeLinks | undefined): void {
  if (links) linksOf.set(model, links);
  else linksOf.delete(model);
}

function toLink(monaco: Monaco, model: editor.ITextModel, links: CodeLinks) {
  return (link: CodeLinks["items"][number]): languages.ILink => {
    const start = model.getPositionAt(link.start);
    const end = model.getPositionAt(link.end);
    return {
      range: monaco.Range.fromPositions(start, end),
      // The model's own URI rides along, so the opener knows whose handler to call.
      url: monaco.Uri.from({
        scheme: SCHEME,
        path: `/${link.target}`,
        query: model.uri.toString(),
      }),
      tooltip: links.title,
    };
  };
}

/**
 * Ctrl+Click (⌘+Click) on a linked stretch of JSON calls the editor's
 * `open` with the link's target instead of opening a browser tab.
 */
export function registerLinks(monaco: Monaco): void {
  monaco.languages.registerLinkProvider("json", {
    provideLinks: (model) => {
      const links = linksOf.get(model);
      return { links: links ? links.items.map(toLink(monaco, model, links)) : [] };
    },
  });
  monaco.editor.registerLinkOpener({
    open: (uri) => {
      if (uri.scheme !== SCHEME) return false;
      const model = monaco.editor.getModel(monaco.Uri.parse(uri.query));
      if (model) linksOf.get(model)?.open(uri.path.slice(1));
      return true;
    },
  });
}
