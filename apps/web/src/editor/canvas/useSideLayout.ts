import { useEffect, useRef } from "react";
import type { Component } from "@ttb/core";
import { useEditor } from "../editorStore";
import { fitView } from "../view";
import { sideFrames } from "./sides";

/**
 * Where the shown sides sit on the canvas and which one is edited; fits the view
 * on first show and again whenever the shown sides change.
 */
export function useSideLayout(component: Component, size: { w: number; h: number }) {
  const side = useEditor((s) => s.side);
  const sideView = useEditor((s) => s.sideView);
  const zoom = useEditor((s) => s.zoom);
  const frames = sideFrames(component, sideView);
  const active = frames.find((f) => f.side === side) ?? frames[0]!;
  const key = frames.map((f) => f.side).join("+");
  const fitted = useRef(key);

  useEffect(() => {
    if (size.w === 0 || size.h === 0) return;
    if (zoom > 0 && fitted.current === key) return;
    fitted.current = key;
    const { sideView: view, setView } = useEditor.getState();
    fitView(component, view, size, setView);
  }, [zoom, key, component, size]);

  return { frames, active, others: frames.filter((f) => f !== active) };
}
