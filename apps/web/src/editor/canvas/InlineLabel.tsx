import { useEffect, useRef } from "react";
import { findNode, spaceLabel, trackSpaces, type GroupNode, type Project } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useEditor, type ActiveSpace } from "../editorStore";
import { nodeSetter } from "../inspector/types";
import { withSpaceLabel } from "../track/trackPath";
import type { Pt } from "./geometry";
import { fromNodeSpace } from "./nodeSpace";

interface InputProps {
  /** Top centre of the box, in screen pixels from the canvas corner. */
  at: Pt;
  label: string;
  value: string;
  onSave(text: string): void;
  onClose(): void;
}

/** A text box over the canvas for one label: Enter or leaving it saves, Esc cancels. */
export function InlineLabel({ at, label, value, onSave, onClose }: InputProps) {
  const input = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => input.current?.select(), []);
  const finish = (text: string | null) => {
    if (done.current) return;
    done.current = true;
    if (text !== null && text !== value) onSave(text);
    onClose();
  };
  return (
    <input
      ref={input}
      className="inline-label"
      aria-label={label}
      placeholder={label}
      defaultValue={value}
      style={{ left: at.x, top: at.y }}
      onKeyDown={(e) => {
        if (e.key === "Enter") finish(e.currentTarget.value);
        if (e.key === "Escape") finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
    />
  );
}

interface View {
  zoom: number;
  pan: Pt;
}

/** A component point → screen pixels, with the edited side `frameX` mm to the right. */
function toScreen(p: Pt, frameX: number, { zoom, pan }: View): Pt {
  return { x: (p.x + frameX - pan.x) * zoom, y: (p.y - pan.y) * zoom };
}

interface SpaceProps {
  root: GroupNode;
  /** The space being labelled, if any. */
  space: ActiveSpace | null;
  frameX: number;
  componentId: string;
  update(recipe: (draft: Project) => void): void;
  onClose(): void;
}

/** Edits the text of a track space in place, just below the space. */
export function SpaceLabelEdit({ root, space, frameX, componentId, update, onClose }: SpaceProps) {
  const { t } = useI18n();
  const { side, zoom, pan } = useEditor();
  if (!space) return null;
  const node = findNode(root, space.trackId);
  const centre = node?.type === "track" ? trackSpaces(node)[space.index] : undefined;
  if (node?.type !== "track" || !centre) return null;
  const set = nodeSetter(update, componentId, side, [node.id]);
  const p = fromNodeSpace(root, node, { x: centre.x, y: centre.y + node.size / 2 });
  return (
    <InlineLabel
      at={toScreen(p, frameX, { zoom, pan })}
      label={t("track.space", { number: spaceLabel({ ...node, labels: [] }, space.index) })}
      value={node.labels[space.index] ?? ""}
      onSave={(text) => set("labels", withSpaceLabel(node.labels, space.index, text))}
      onClose={onClose}
    />
  );
}
