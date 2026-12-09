import { useEffect, useRef, useState } from "react";

interface Props {
  initial: string;
  /** Saves the text; `move` says the key that finished editing. */
  onCommit(text: string, move: "Enter" | "Tab" | "blur", shift: boolean): void;
  onCancel(): void;
}

/** In-place editor of one cell: Enter/Tab save and move, Esc drops the change. */
export function CellInput({ initial, onCommit, onCancel }: Props) {
  const [text, setText] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = input.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, []);

  const finish = (move: "Enter" | "Tab" | "blur", shift = false) => {
    if (done.current) return;
    done.current = true;
    onCommit(text, move, shift);
  };

  return (
    <input
      ref={input}
      className="tg-input"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => finish("blur")}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          finish(e.key, e.shiftKey);
        } else if (e.key === "Escape") {
          done.current = true;
          onCancel();
        }
      }}
    />
  );
}
