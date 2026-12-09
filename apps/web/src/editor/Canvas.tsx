import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from "react";
import { createNode, findNode, parseRichText, snap, type Node } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useStore } from "zustand";
import { useProjectStore } from "../state/context";
import { getComponent, globalBounds, sideRoot } from "./commands";
import { useEditor, type Tool } from "./editorStore";
import { toReact } from "./toReact";
import { fitView } from "./view";

type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

type Drag =
  | { kind: "move"; start: Pt; orig: Map<string, Pt>; moved: boolean }
  | { kind: "resize"; id: string; handle: Handle; start: Pt; box: Box; origin: Pt }
  | { kind: "create"; tool: Tool; start: Pt; current: Pt }
  | { kind: "marquee"; start: Pt; current: Pt; additive: boolean }
  | { kind: "pan"; startScreen: Pt; pan: Pt };

interface Pt {
  x: number;
  y: number;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Local size fields of a resizable node. */
function sizeOf(n: Node): { w: number; h: number } | undefined {
  if (n.type === "rect" || n.type === "ellipse" || n.type === "image") return { w: n.w, h: n.h };
  if (n.type === "text") return { w: n.box.w, h: n.box.h };
  return undefined;
}

function applySize(n: Node, w: number, h: number) {
  if (n.type === "rect" || n.type === "ellipse" || n.type === "image") {
    n.w = w;
    n.h = h;
  } else if (n.type === "text") {
    n.box.w = w;
    n.box.h = h;
  }
}

function resizeBox(b: Box, handle: Handle, dx: number, dy: number, min = 0.5): Box {
  let { x, y, w, h } = b;
  if (handle.includes("w")) {
    x = Math.min(b.x + dx, b.x + b.w - min);
    w = b.w - (x - b.x);
  }
  if (handle.includes("e")) w = Math.max(min, b.w + dx);
  if (handle.includes("n")) {
    y = Math.min(b.y + dy, b.y + b.h - min);
    h = b.h - (y - b.y);
  }
  if (handle.includes("s")) h = Math.max(min, b.h + dy);
  return { x, y, w, h };
}

interface Props {
  componentId: string;
  renderCtx: RenderContext;
  onPlaceImage(at: Pt): void;
  onCursor(p: Pt | null): void;
}

export function Canvas({ componentId, renderCtx, onPlaceImage, onCursor }: Props) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const component = getComponent(project, componentId)!;
  const {
    selection,
    tool,
    side,
    zoom,
    pan,
    snap: step,
    showGuides,
    select,
    toggle,
    setTool,
    setView,
  } = useEditor();
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);

  // Track the viewport size.
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Fit the component on first show.
  useEffect(() => {
    if (zoom === 0 && size.w > 0 && size.h > 0) fitView(component, size, setView);
  }, [zoom, size, component, setView]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        setSpaceDown(true);
      }
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && setSpaceDown(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const rendered = useMemo(
    () => renderSide(component, side, renderCtx),
    [component, side, renderCtx],
  );
  const root = sideRoot(component, side);

  // Wheel: ctrl/cmd zooms at the cursor, otherwise pans. Non-passive to stop page zoom.
  useEffect(() => {
    const el = svg.current;
    if (!el || zoom === 0) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { zoom: z, pan: p } = useEditor.getState();
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const mx = p.x + (e.clientX - rect.left) / z;
        const my = p.y + (e.clientY - rect.top) / z;
        const nz = Math.min(60, Math.max(0.5, z * Math.exp(-e.deltaY * 0.002)));
        setView(nz, { x: mx - (e.clientX - rect.left) / nz, y: my - (e.clientY - rect.top) / nz });
      } else {
        setView(z, { x: p.x + e.deltaX / z, y: p.y + e.deltaY / z });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoom, setView]);

  if (!root) return <div ref={wrap} className="canvas-wrap" />;

  const toMm = (e: { clientX: number; clientY: number }): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: pan.x + (e.clientX - r.left) / zoom, y: pan.y + (e.clientY - r.top) / zoom };
  };

  /** Chain of node ids from the hit element up to the side root (deepest first). */
  const hitChain = (target: EventTarget | null): string[] => {
    const chain: string[] = [];
    let el = target instanceof Element ? target.closest("[data-node-id]") : null;
    while (el) {
      chain.push(el.getAttribute("data-node-id")!);
      el = el.parentElement?.closest("[data-node-id]") ?? null;
    }
    return chain;
  };

  const pickTarget = (chain: string[], deep: boolean): string | undefined => {
    const inRoot = chain.filter((id) => id !== root.id);
    const id = deep ? inRoot[0] : inRoot[inRoot.length - 1];
    if (!id) return undefined;
    // Locked nodes (or nodes inside locked ones) are not selectable on the canvas.
    if (inRoot.some((x) => findNode(root, x)?.locked)) return undefined;
    return id;
  };

  const onPointerDown = (e: RPointerEvent<SVGSVGElement>) => {
    svg.current!.setPointerCapture(e.pointerId);
    const p = toMm(e);
    if (e.button === 1 || tool === "hand" || spaceDown) {
      setDrag({ kind: "pan", startScreen: { x: e.clientX, y: e.clientY }, pan });
      return;
    }
    if (e.button !== 0) return;
    const handle = (e.target as Element).getAttribute?.("data-handle") as Handle | null;
    if (handle && selection.length === 1) {
      const id = selection[0]!;
      const n = findNode(root, id);
      const s = n && sizeOf(n);
      if (n && s && !n.locked) {
        store.getState().begin();
        setDrag({
          kind: "resize",
          id,
          handle,
          start: p,
          box: { x: n.transform.x, y: n.transform.y, w: s.w, h: s.h },
          origin: p,
        });
      }
      return;
    }
    if (tool === "image") {
      onPlaceImage(p);
      return;
    }
    if (tool !== "select") {
      setDrag({ kind: "create", tool, start: p, current: p });
      return;
    }
    const target = pickTarget(hitChain(e.target), e.detail >= 2);
    if (!target) {
      setDrag({ kind: "marquee", start: p, current: p, additive: e.shiftKey });
      if (!e.shiftKey) select([]);
      return;
    }
    let ids = selection;
    if (e.shiftKey) {
      toggle(target);
      return;
    }
    if (!selection.includes(target)) {
      ids = [target];
      select(ids);
    }
    const orig = new Map<string, Pt>();
    for (const id of ids) {
      const n = findNode(root, id);
      if (n && !n.locked) orig.set(id, { x: n.transform.x, y: n.transform.y });
    }
    store.getState().begin();
    setDrag({ kind: "move", start: p, orig, moved: false });
  };

  const onPointerMove = (e: RPointerEvent<SVGSVGElement>) => {
    const p = toMm(e);
    onCursor(p);
    if (!drag) return;
    switch (drag.kind) {
      case "pan":
        setView(zoom, {
          x: drag.pan.x - (e.clientX - drag.startScreen.x) / zoom,
          y: drag.pan.y - (e.clientY - drag.startScreen.y) / zoom,
        });
        break;
      case "move": {
        const dx = p.x - drag.start.x;
        const dy = p.y - drag.start.y;
        if (!drag.moved && Math.hypot(dx, dy) * zoom < 3) return;
        if (!drag.moved) setDrag({ ...drag, moved: true });
        store.getState().update((d) => {
          const r = sideRoot(getComponent(d, componentId)!, side)!;
          for (const [id, o] of drag.orig) {
            const n = findNode(r, id);
            if (!n) continue;
            n.transform.x = e.altKey ? o.x + dx : snap(o.x + dx, step);
            n.transform.y = e.altKey ? o.y + dy : snap(o.y + dy, step);
          }
        });
        break;
      }
      case "resize": {
        const dx = p.x - drag.origin.x;
        const dy = p.y - drag.origin.y;
        const b = resizeBox(drag.box, drag.handle, dx, dy);
        const s = (v: number) => (e.altKey ? v : snap(v, step));
        store.getState().update((d) => {
          const n = findNode(sideRoot(getComponent(d, componentId)!, side)!, drag.id);
          if (!n) return;
          n.transform.x = s(b.x);
          n.transform.y = s(b.y);
          applySize(n, Math.max(0.5, s(b.w)), Math.max(0.5, s(b.h)));
        });
        break;
      }
      case "create":
      case "marquee":
        setDrag({ ...drag, current: p });
        break;
    }
  };

  const onPointerUp = () => {
    if (!drag) return;
    if (drag.kind === "move" || drag.kind === "resize") store.getState().commit();
    if (drag.kind === "create") {
      const b = normBox(drag.start, drag.current);
      const clicked = b.w * zoom < 4 && b.h * zoom < 4;
      const box = clicked
        ? { x: snap(b.x, step), y: snap(b.y, step), w: 20, h: drag.tool === "text" ? 8 : 12 }
        : snapBox(b, step);
      const node = makeNode(drag.tool, box);
      if (node) {
        store.getState().update((d) => {
          const c = getComponent(d, componentId)!;
          if (side === "back" && !c.back) return;
          sideRoot(c, side)!.children.push(node);
        });
        select([node.id]);
        setTool("select");
      }
    }
    if (drag.kind === "marquee") {
      const m = normBox(drag.start, drag.current);
      if (m.w > 0.5 || m.h > 0.5) {
        const hits = root.children
          .filter((n) => n.visible && !n.locked)
          .filter((n) => {
            const b = globalBounds(root, n.id)!;
            return b.x < m.x + m.w && b.x + b.w > m.x && b.y < m.y + m.h && b.y + b.h > m.y;
          })
          .map((n) => n.id);
        select(drag.additive ? [...new Set([...selection, ...hits])] : hits);
      }
    }
    setDrag(null);
  };

  const b = component.bleed;
  const W = component.width;
  const H = component.height;
  const vw = size.w / (zoom || 1);
  const vh = size.h / (zoom || 1);
  const px = 1 / (zoom || 1); // one screen pixel in mm
  const outside = `M${pan.x - 10} ${pan.y - 10}h${vw + 20}v${vh + 20}h${-vw - 20}Z M${-b} ${-b}v${H + 2 * b}h${W + 2 * b}v${-H - 2 * b}Z`;

  const selBoxes = selection
    .map((id) => ({ id, b: globalBounds(root, id) }))
    .filter((x): x is { id: string; b: Box } => !!x.b);
  const single = selection.length === 1 ? findNode(root, selection[0]!) : undefined;
  const handles =
    single && sizeOf(single) && !single.locked && single.transform.rotate === 0
      ? selBoxes[0]?.b
      : undefined;
  const preview =
    drag && (drag.kind === "create" || drag.kind === "marquee")
      ? normBox(drag.start, drag.current)
      : null;

  const cursor =
    drag?.kind === "pan"
      ? "grabbing"
      : tool === "hand" || spaceDown
        ? "grab"
        : tool === "select"
          ? "default"
          : "crosshair";

  return (
    <div ref={wrap} className="canvas-wrap">
      {zoom > 0 && (
        <svg
          ref={svg}
          className="canvas"
          width={size.w}
          height={size.h}
          viewBox={`${pan.x} ${pan.y} ${vw} ${vh}`}
          style={{ cursor }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => onCursor(null)}
          data-testid="canvas"
        >
          <defs>{rendered.defs.map((d, i) => toReact(d, i))}</defs>
          <rect className="paper" x={-b} y={-b} width={W + 2 * b} height={H + 2 * b} />
          {toReact(rendered.content)}
          <path className="pasteboard" d={outside} fillRule="evenodd" pointerEvents="none" />
          {showGuides && (
            <g className="guides" pointerEvents="none" strokeWidth={px}>
              <rect
                className="bleed"
                x={-b}
                y={-b}
                width={W + 2 * b}
                height={H + 2 * b}
                strokeDasharray={`${4 * px} ${3 * px}`}
              />
              <rect className="trim" width={W} height={H} rx={component.radius} />
              <rect
                className="safe"
                x={component.safe}
                y={component.safe}
                width={Math.max(0, W - 2 * component.safe)}
                height={Math.max(0, H - 2 * component.safe)}
                strokeDasharray={`${1 * px} ${3 * px}`}
              />
            </g>
          )}
          <g className="selection" strokeWidth={px * 1.5}>
            {selBoxes.map(({ id, b: r }) => (
              <rect key={id} x={r.x} y={r.y} width={r.w} height={r.h} pointerEvents="none" />
            ))}
            {handles &&
              HANDLES.map((hd) => {
                const hx =
                  handles.x + (hd.includes("w") ? 0 : hd.includes("e") ? handles.w : handles.w / 2);
                const hy =
                  handles.y + (hd.includes("n") ? 0 : hd.includes("s") ? handles.h : handles.h / 2);
                return (
                  <rect
                    key={hd}
                    className={`handle h-${hd}`}
                    data-handle={hd}
                    x={hx - 4 * px}
                    y={hy - 4 * px}
                    width={8 * px}
                    height={8 * px}
                  />
                );
              })}
            {preview && (
              <rect
                className="marquee"
                x={preview.x}
                y={preview.y}
                width={preview.w}
                height={preview.h}
                pointerEvents="none"
              />
            )}
          </g>
        </svg>
      )}
    </div>
  );
}

function normBox(a: Pt, b: Pt): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

function snapBox(b: Box, step: number): Box {
  const x = snap(b.x, step);
  const y = snap(b.y, step);
  return {
    x,
    y,
    w: Math.max(step || 0.5, snap(b.x + b.w, step) - x),
    h: Math.max(step || 0.5, snap(b.y + b.h, step) - y),
  };
}

function makeNode(tool: Tool, b: Box): Node | undefined {
  const transform = { x: b.x, y: b.y, rotate: 0, scaleX: 1, scaleY: 1 };
  switch (tool) {
    case "rect":
      return createNode({
        type: "rect",
        name: "Rectangle",
        transform,
        w: b.w,
        h: b.h,
        style: { fill: "#93b2e2" },
      });
    case "ellipse":
      return createNode({
        type: "ellipse",
        name: "Ellipse",
        transform,
        w: b.w,
        h: b.h,
        style: { fill: "#93b2e2" },
      });
    case "text":
      return createNode({
        type: "text",
        name: "Text",
        transform,
        box: { w: b.w, h: b.h, fit: "shrink" },
        content: parseRichText("Text"),
      });
    default:
      return undefined;
  }
}
