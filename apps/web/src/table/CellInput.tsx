import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import type { Column } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { UPLOAD_OPTION, useUploads } from "../resources/useUploads";
import { useTableAssets } from "./tableAssets";

type Move = "Enter" | "Tab" | "blur";

interface Props {
  column: Column;
  initial: string;
  /** Saves the text; `move` says the key that finished editing. */
  onCommit(text: string, move: Move, shift: boolean): void;
  onCancel(): void;
}

/** A hex colour the picker can show; anything else starts it at black. */
const pickerColor = (text: string) => (/^#[0-9a-f]{6}$/i.test(text) ? text : "#000000");

/**
 * In-place editor of one cell: Enter/Tab save and move, Esc drops the change.
 * Text cells take Shift+Enter as a line break; colour cells add a picker,
 * picture cells list the project's pictures.
 */
export function CellInput({ column, initial, onCommit, onCancel }: Props) {
  const { t } = useI18n();
  const { images, suggestions } = useTableAssets();
  const { uploadImages } = useUploads();
  const names = suggestions(column.id);
  const [text, setText] = useState(initial);
  const field = useRef<HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement>(null);
  const done = useRef(false);
  // The file dialog takes focus from the picture list; that blur must not save.
  const isUploading = useRef(false);
  // A column of names (variants, terrains) gets a one-line field with suggestions.
  const multiline = column.type === "text" && names.length === 0;

  useEffect(() => {
    const el = field.current;
    el?.focus();
    el?.setSelectionRange?.(el.value.length, el.value.length);
  }, []);

  const finish = (move: Move, shift = false, value = text) => {
    if (done.current) return;
    done.current = true;
    onCommit(value, move, shift);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Enter" && e.shiftKey && multiline) return;
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      finish(e.key, e.shiftKey);
    } else if (e.key === "Escape") {
      done.current = true;
      onCancel();
    }
  };
  // Moving between the text field and the colour picker keeps the editor open.
  const onBlur = (e: FocusEvent) => {
    const to = e.relatedTarget as HTMLElement | null;
    if (!isUploading.current && !to?.closest(".tg-editor")) finish("blur");
  };
  const common = { ref: field, className: "tg-input", value: text, onBlur, onKeyDown };

  if (column.type === "choice") {
    const options = column.options ?? [];
    const off = text && !options.includes(text) ? [text] : [];
    return (
      <select {...common} onChange={(e) => finish("Enter", false, e.target.value)}>
        <option value="">—</option>
        {[...off, ...options].map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }
  if (column.type === "image") {
    const choose = async (value: string) => {
      if (value !== UPLOAD_OPTION) return finish("Enter", false, value);
      isUploading.current = true;
      const [asset] = await uploadImages(undefined, false).finally(() => {
        isUploading.current = false;
      });
      if (asset) finish("Enter", false, asset.id);
      else field.current?.focus();
    };
    return (
      <select {...common} onChange={(e) => void choose(e.target.value)}>
        <option value="">{t("table.noPicture")}</option>
        {images.map((asset) => (
          <option key={asset.id} value={asset.id}>
            {asset.name}
          </option>
        ))}
        <option value={UPLOAD_OPTION}>{t("table.uploadPicture")}</option>
      </select>
    );
  }
  if (multiline) {
    const rows = Math.min(6, text.split("\n").length);
    return <textarea {...common} rows={rows} onChange={(e) => setText(e.target.value)} />;
  }
  return (
    <span className="tg-cell-row tg-editor">
      {column.type === "color" && (
        <input
          type="color"
          className="tg-picker"
          aria-label={t("table.pickColor")}
          value={pickerColor(text)}
          onChange={(e) => setText(e.target.value)}
          onBlur={onBlur}
        />
      )}
      <input
        {...common}
        list={names.length ? `tg-names-${column.id}` : undefined}
        onChange={(e) => setText(e.target.value)}
      />
      {names.length > 0 && (
        <datalist id={`tg-names-${column.id}`}>
          {names.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      )}
    </span>
  );
}
