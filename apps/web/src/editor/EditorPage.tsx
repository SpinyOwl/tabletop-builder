import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { useStore } from "zustand";
import { createNode, type Node } from "@ttb/core";
import { createContext } from "@ttb/render-svg";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { Canvas } from "./Canvas";
import { fitView } from "./view";
import {
  addNodes,
  deleteNodes,
  duplicateNodes,
  ensureSide,
  getComponent,
  groupNodes,
  moveNodes,
  sideRoot,
} from "./commands";
import { useEditor, type Tool } from "./editorStore";
import { pickImages } from "./images";
import { Inspector } from "./Inspector";
import { LayersPanel } from "./LayersPanel";
import { canvasMeasure } from "./measure";
import { useAssetHrefs } from "./useAssetHrefs";

const TOOLS: { tool: Tool; icon: string; key: string }[] = [
  { tool: "select", icon: "↖", key: "v" },
  { tool: "rect", icon: "▭", key: "r" },
  { tool: "ellipse", icon: "◯", key: "e" },
  { tool: "text", icon: "T", key: "t" },
  { tool: "image", icon: "▣", key: "i" },
  { tool: "hand", icon: "✋", key: "h" },
];

export function EditorPage() {
  const { projectId = "", componentId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  const reset = useEditor((s) => s.reset);

  useEffect(() => {
    reset();
  }, [componentId, reset]);

  if (missing) {
    return (
      <div className="page">
        <p>{t("project.notFound")}</p>
        <Link to="/">{t("project.toLibrary")}</Link>
      </div>
    );
  }
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  if (!getComponent(project, componentId)) {
    return (
      <div className="page">
        <p>{t("editor.componentNotFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <Editor componentId={componentId} />;
}

function Editor({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const canUndo = useStore(store, (s) => s.past.length > 0);
  const canRedo = useStore(store, (s) => s.future.length > 0);
  const status = useStore(store, (s) => s.status);
  const platform = usePlatform();
  const { t } = useI18n();
  const editor = useEditor();
  const {
    selection,
    tool,
    side,
    zoom,
    pan,
    snap,
    showGuides,
    select,
    setTool,
    setSide,
    setView,
    setSnap,
    setShowGuides,
  } = editor;
  const component = getComponent(project, componentId)!;
  const assetHref = useAssetHrefs(project);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [fontsReady, setFontsReady] = useState(0);

  useEffect(() => {
    void document.fonts?.ready.then(() => setFontsReady((v) => v + 1));
  }, []);

  const iconMap = useMemo(
    () => new Map(project.icons.map((i) => [i.code, i.asset])),
    [project.icons],
  );
  const keywordMap = useMemo(
    () => new Map(project.keywords.map((k) => [k.name, k.style])),
    [project.keywords],
  );
  const renderCtx = useMemo(
    () =>
      createContext({
        target: "editor",
        assetHref,
        icons: iconMap,
        keywords: keywordMap,
        measure: canvasMeasure,
        idPrefix: `e${fontsReady}_`,
      }),
    // assetHref changes identity on every render; asset loading bumps project anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [iconMap, keywordMap, fontsReady, project.assets],
  );

  const edit = useCallback(
    (fn: (c: typeof component) => void) =>
      store.getState().update((d) => fn(getComponent(d, componentId)!)),
    [store, componentId],
  );

  const insert = (nodes: Node[]) => {
    edit((c) => addNodes(c, side, nodes, selection[selection.length - 1]));
    select(nodes.map((n) => n.id));
  };

  const placeImage = async (at?: { x: number; y: number }) => {
    const [asset] = await pickImages(platform);
    setTool("select");
    if (!asset) return;
    const ratio = asset.px ? asset.px.height / asset.px.width : 1;
    const w = Math.min(component.width * 0.8, 40);
    const h = w * ratio;
    const node = createNode({
      type: "image",
      name: asset.name.replace(/\.[^.]+$/, ""),
      asset: asset.id,
      w,
      h,
      transform: {
        x: at?.x ?? (component.width - w) / 2,
        y: at?.y ?? (component.height - h) / 2,
        rotate: 0,
        scaleX: 1,
        scaleY: 1,
      },
    });
    store.getState().update((d) => {
      if (!d.assets.some((a) => a.id === asset.id)) d.assets.push(asset);
      addNodes(getComponent(d, componentId)!, side, [node]);
    });
    select([node.id]);
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      const mod = e.ctrlKey || e.metaKey;
      const s = useEditor.getState();
      const ps = store.getState();
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) ps.redo();
        else ps.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        ps.redo();
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        let created: string[] = [];
        ps.update(
          (d) =>
            void (created = duplicateNodes(getComponent(d, componentId)!, s.side, s.selection)),
        );
        s.select(created);
      } else if (mod && e.key.toLowerCase() === "g") {
        e.preventDefault();
        let id: string | undefined;
        ps.update(
          (d) => void (id = groupNodes(getComponent(d, componentId)!, s.side, s.selection)),
        );
        if (id) s.select([id]);
      } else if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const root = sideRoot(getComponent(ps.project!, componentId)!, s.side);
        s.select(root?.children.filter((n) => !n.locked).map((n) => n.id) ?? []);
      } else if (mod && e.key === "0") {
        e.preventDefault();
        const r = document.querySelector(".canvas-wrap")?.getBoundingClientRect();
        if (r)
          fitView(getComponent(ps.project!, componentId)!, { w: r.width, h: r.height }, s.setView);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (!s.selection.length) return;
        e.preventDefault();
        ps.update((d) => deleteNodes(getComponent(d, componentId)!, s.side, s.selection));
        s.select([]);
      } else if (e.key === "Escape") {
        s.select([]);
        s.setTool("select");
      } else if (e.key.startsWith("Arrow") && s.selection.length) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : s.snap || 0.5;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        ps.update((d) => moveNodes(getComponent(d, componentId)!, s.side, s.selection, dx, dy));
      } else if (!mod && !e.altKey) {
        const hit = TOOLS.find((x) => x.key === e.key.toLowerCase());
        if (hit) {
          if (hit.tool === "image") void placeImage();
          else s.setTool(hit.tool);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // placeImage is recreated each render but only reads stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, componentId]);

  const zoomBy = (f: number) => {
    const r = document.querySelector(".canvas-wrap")?.getBoundingClientRect();
    if (!r) return;
    const cx = pan.x + r.width / zoom / 2;
    const cy = pan.y + r.height / zoom / 2;
    const nz = Math.min(60, Math.max(0.5, zoom * f));
    setView(nz, { x: cx - r.width / nz / 2, y: cy - r.height / nz / 2 });
  };

  return (
    <div className="editor">
      <div className="editor-bar">
        <Link to={`/p/${project.id}`} className="crumb">
          ← {project.name}
        </Link>
        <strong className="editor-title">{component.name}</strong>
        <div className="seg" role="group" aria-label={t("editor.side")}>
          {(["face", "back"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={side === s}
              onClick={() => {
                if (s === "back" && !component.back) edit((c) => void ensureSide(c, "back"));
                setSide(s);
              }}
            >
              {t(`side.${s}`)}
            </button>
          ))}
        </div>
        <div className="toolbar">
          <button
            type="button"
            className="icon-btn"
            title={`${t("editor.undo")} (Ctrl+Z)`}
            aria-label={t("editor.undo")}
            disabled={!canUndo}
            onClick={() => store.getState().undo()}
          >
            ↶
          </button>
          <button
            type="button"
            className="icon-btn"
            title={`${t("editor.redo")} (Ctrl+Shift+Z)`}
            aria-label={t("editor.redo")}
            disabled={!canRedo}
            onClick={() => store.getState().redo()}
          >
            ↷
          </button>
        </div>
        <span className="save-status mono muted" aria-live="polite">
          {t(`save.${status}`)}
        </span>
      </div>

      <div className="editor-body">
        <aside className="side-panel left">
          <div className="tools" role="toolbar" aria-label={t("editor.tools")}>
            {TOOLS.map((x) => (
              <button
                key={x.tool}
                type="button"
                className="tool"
                aria-pressed={tool === x.tool}
                title={`${t(`tool.${x.tool}`)} (${x.key.toUpperCase()})`}
                aria-label={t(`tool.${x.tool}`)}
                onClick={() => (x.tool === "image" ? void placeImage() : setTool(x.tool))}
              >
                {x.icon}
              </button>
            ))}
          </div>
          <details className="insert">
            <summary>+ {t("editor.insert")}</summary>
            <div className="insert-list">
              <button
                type="button"
                className="btn small"
                onClick={() =>
                  insert([
                    createNode({
                      type: "gear",
                      name: "Gear",
                      teeth: 12,
                      outerR: 15,
                      innerR: 12,
                      style: { fill: "#93b2e2", stroke: "#34588c" },
                      transform: { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 },
                    }),
                  ])
                }
              >
                ⚙ {t("node.gear")}
              </button>
              <button
                type="button"
                className="btn small"
                onClick={() =>
                  insert([
                    createNode({
                      type: "grid",
                      name: "Grid",
                      kind: "hex",
                      cols: 4,
                      rows: 4,
                      cell: 10,
                      style: { stroke: "#34588c" },
                      transform: { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 },
                    }),
                  ])
                }
              >
                # {t("node.grid")}
              </button>
              <button
                type="button"
                className="btn small"
                onClick={() =>
                  insert([
                    createNode({
                      type: "repeat",
                      name: "Pips",
                      count: 3,
                      spacing: 1,
                      child: createNode({
                        type: "ellipse",
                        name: "Pip",
                        w: 4,
                        h: 4,
                        style: { fill: "#c0392b" },
                      }),
                      transform: { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 },
                    }),
                  ])
                }
              >
                ⁂ {t("node.repeat")}
              </button>
            </div>
          </details>
          <h2 className="label pad">{t("editor.layers")}</h2>
          <LayersPanel componentId={componentId} />
        </aside>

        <section className="stage">
          <Canvas
            componentId={componentId}
            renderCtx={renderCtx}
            onPlaceImage={(p) => void placeImage(p)}
            onCursor={setCursor}
          />
          <div className="statusbar mono">
            <span>
              {component.width} × {component.height} mm
            </span>
            <span>{cursor ? `${cursor.x.toFixed(1)}, ${cursor.y.toFixed(1)} mm` : ""}</span>
            <span className="grow" />
            <label className="f-inline">
              {t("editor.snap")}
              <select value={snap} onChange={(e) => setSnap(Number(e.target.value))}>
                {[0, 0.1, 0.5, 1, 2, 5].map((v) => (
                  <option key={v} value={v}>
                    {v ? `${v} mm` : t("editor.off")}
                  </option>
                ))}
              </select>
            </label>
            <label className="f-inline">
              <input
                type="checkbox"
                checked={showGuides}
                onChange={(e) => setShowGuides(e.target.checked)}
              />
              {t("editor.guides")}
            </label>
            <button
              type="button"
              className="icon-btn"
              title={t("editor.zoomOut")}
              onClick={() => zoomBy(1 / 1.25)}
            >
              −
            </button>
            <button
              type="button"
              className="linklike"
              title={t("editor.fit")}
              onClick={() => {
                const r = document.querySelector(".canvas-wrap")?.getBoundingClientRect();
                if (r) fitView(component, { w: r.width, h: r.height }, setView);
              }}
            >
              {Math.round((zoom / 3.78) * 100)}%
            </button>
            <button
              type="button"
              className="icon-btn"
              title={t("editor.zoomIn")}
              onClick={() => zoomBy(1.25)}
            >
              +
            </button>
          </div>
        </section>

        <aside className="side-panel right">
          <Inspector componentId={componentId} />
        </aside>
      </div>
    </div>
  );
}
