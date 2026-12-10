import { useEffect, useMemo, useSyncExternalStore } from "react";
import { hasHtml, type Project } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import type { FontSources } from "../export/fontLibrary";
import { usePlatform } from "../platform/context";
import type { LiveBlocks } from "./liveBlocks";

/** One project's live blocks and a counter that moves when new ones are drawn. */
interface Store {
  live?: LiveBlocks;
  started: boolean;
  generation: number;
  listeners: Set<() => void>;
}

const stores = new Map<string, Store>();
// Unit tests run in jsdom, which can't start the wasm engine.
const ENABLED = import.meta.env.MODE !== "test";

function storeFor(projectId: string): Store {
  let store = stores.get(projectId);
  if (!store) {
    store = { started: false, generation: 0, listeners: new Set() };
    stores.set(projectId, store);
  }
  return store;
}

function bump(store: Store): void {
  store.generation++;
  for (const listener of store.listeners) listener();
}

/** Loads the engine side once per project; renders pick it up on the bump. */
function start(store: Store, project: Project, sources: FontSources): void {
  if (store.started) return;
  store.started = true;
  void import("./liveBlocks").then(({ createLiveBlocks }) => {
    store.live = createLiveBlocks(project, sources, () => bump(store));
    bump(store);
  });
}

export interface HtmlBlocksHandle {
  /** For RenderContext.htmlBlock; absent while the project has no html nodes. */
  htmlBlock: RenderContext["htmlBlock"];
  /** Changes whenever blocks finish drawing, so renders that use them rerun. */
  generation: number;
  live: LiveBlocks | undefined;
}

/**
 * HTML blocks for the project's on-screen renders. The engine and its fonts
 * load on demand, only once a component has an html node.
 */
export function useHtmlBlocks(project: Project): HtmlBlocksHandle {
  const platform = usePlatform();
  const needed = useMemo(() => ENABLED && hasHtml(project.components), [project.components]);
  const store = storeFor(project.id);
  const generation = useSyncExternalStore(
    (listener) => {
      store.listeners.add(listener);
      return () => store.listeners.delete(listener);
    },
    () => store.generation,
  );

  useEffect(() => {
    if (needed) start(store, project, platform);
  }, [needed, store, project, platform]);

  // Renders below read the project through the blocks, so it must be current now.
  store.live?.setProject(project);
  const live = needed ? store.live : undefined;
  return { htmlBlock: live?.lookup, generation, live };
}
