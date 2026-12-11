import { useEffect, useRef } from "react";
import { useEditor } from "../editorStore";
import type { Pt } from "./geometry";

interface View {
  zoom: number;
  pan: Pt;
}

/** Component mm → CSS position over the canvas, where the edited side sits `frameX` mm right. */
function screenPosition(p: Pt, frameX: number, { zoom, pan }: View) {
  return { left: (p.x + frameX - pan.x) * zoom, top: (p.y - pan.y) * zoom };
}

interface InputProps {
  /** Top centre of the box, in component millimetres. */
  at: Pt;
  /** How far right of the canvas origin the edited side is drawn, in mm. */
  frameX: number;
  label: string;
  value: string;
  onSave(text: string): void;
  onClose(): void;
}

/** A text box over the canvas for one label: Enter or leaving it saves, Esc cancels. */
export function InlineLabel({ at, frameX, label, value, onSave, onClose }: InputProps) {
  const { zoom, pan } = useEditor();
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
      style={screenPosition(at, frameX, { zoom, pan })}
      onKeyDown={(e) => {
        if (e.key === "Enter") finish(e.currentTarget.value);
        if (e.key === "Escape") finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
    />
  );
}
