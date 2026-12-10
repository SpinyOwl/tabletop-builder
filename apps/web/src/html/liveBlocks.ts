import type { HtmlNode, Project } from "@ttb/core";
import type { AssetStore } from "@ttb/platform";
import { HtmlBlocks, type HtmlBlockIssue, type Point } from "@ttb/render-html";
import type { RenderContext, SvgEl } from "@ttb/render-svg";
import { assetDataUrls } from "../export/assetUrls";
import { loadFontLibrary } from "../export/fontLibrary";
import { htmlEngine, htmlFontQueries } from "../export/htmlBlocks";

/** Quiet time after the last change before blocks are drawn: typing stays smooth. */
const DEBOUNCE_MS = 150;

/** HTML blocks for the editor's live renders of one project. */
export interface LiveBlocks {
  lookup(node: HtmlNode, ctx: RenderContext): SvgEl | undefined;
  setProject(project: Project): void;
  currentIssues(nodeId: string): HtmlBlockIssue[];
  /** Offset in the markup source of the tag drawn at a point (mm from the block's corner). */
  locate(nodeId: string, point: Point): number | undefined;
}

/**
 * Draws html nodes for on-screen renders. Renders are synchronous, so a block
 * not drawn yet shows its last drawing (or nothing) and `onDrawn` asks for a
 * new render once the engine is done. Images go in as data: URLs, which the
 * engine can read, unlike the editor's blob: URLs.
 */
export function createLiveBlocks(
  initial: Project,
  assets: AssetStore,
  onDrawn: () => void,
): LiveBlocks {
  let project = initial;
  const engine = htmlEngine();
  const blocks = new HtmlBlocks(project, engine);
  const shown = new Map<string, SvgEl>();
  let images = new Map<string, string>();
  let imagesOf: Project["assets"] | undefined;
  let ready: Promise<void> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let loaded = false;

  const loadImages = async () => {
    imagesOf = project.assets;
    images = await assetDataUrls(project, assets);
  };
  const prepare = () =>
    (ready ??= Promise.all([
      loadFontLibrary(project, htmlFontQueries(project), assets).then((f) =>
        engine.addFonts(f.files),
      ),
      loadImages(),
    ]).then(() => {
      loaded = true;
      onDrawn();
    }));

  const draw = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      void blocks.drawPending().then(onDrawn);
    }, DEBOUNCE_MS);
  };

  return {
    lookup(node, ctx) {
      if (!loaded) {
        void prepare();
        return undefined;
      }
      const block = blocks.lookup(node, { ...ctx, assetHref: (id) => images.get(id) });
      if (block) shown.set(node.id, block);
      else if (blocks.pendingCount) draw();
      return block ?? shown.get(node.id);
    },
    setProject(next) {
      project = next;
      blocks.setProject(next);
      if (loaded && imagesOf !== next.assets) void loadImages().then(onDrawn);
    },
    currentIssues: (nodeId) => blocks.currentIssues(nodeId),
    locate: (nodeId, point) => blocks.locate(nodeId, point),
  };
}
