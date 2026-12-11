import { useState } from "react";
import { BOARD_SIZES, sheetsToPrint, type BoardKind, type BoardSpec } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";

const KINDS: readonly BoardKind[] = ["hexMap", "squareMap", "scoreTrack", "blank"];
const CUSTOM = "custom";

function SizePicker(props: {
  size: { width: number; height: number };
  onChange(size: { width: number; height: number }): void;
}) {
  const { t } = useI18n();
  const { width, height } = props.size;
  const preset = BOARD_SIZES.find((p) => p.width === width && p.height === height)?.id ?? CUSTOM;
  const [custom, setCustom] = useState(preset === CUSTOM);
  const pick = (id: string) => {
    const p = BOARD_SIZES.find((x) => x.id === id);
    setCustom(!p);
    if (p) props.onChange({ width: p.width, height: p.height });
  };
  const mm = (label: string, value: number, set: (v: number) => void) => (
    <label className="f-row">
      <span>{label}</span>
      <input
        type="number"
        min={50}
        value={value}
        onChange={(e) => Number(e.target.value) > 0 && set(Number(e.target.value))}
      />
    </label>
  );
  return (
    <div className="board-size">
      <label className="f-row">
        <span>{t("board.size")}</span>
        <select value={custom ? CUSTOM : preset} onChange={(e) => pick(e.target.value)}>
          {BOARD_SIZES.map((p) => (
            <option key={p.id} value={p.id}>
              {t(`board.size.${p.id}` as const, { label: p.label })}
            </option>
          ))}
          <option value={CUSTOM}>{t("board.size.custom")}</option>
        </select>
      </label>
      {custom && (
        <div className="f-pair">
          {mm(t("board.width"), width, (w) => props.onChange({ width: w, height }))}
          {mm(t("board.height"), height, (h) => props.onChange({ width, height: h }))}
        </div>
      )}
    </div>
  );
}

/** Board kind and size, with how many A4 sheets it prints on. */
export function NewBoardForm({
  onCreate,
  onCancel,
}: {
  onCreate(spec: BoardSpec): void;
  onCancel(): void;
}) {
  const { t } = useI18n();
  const [kind, setKind] = useState<BoardKind>("hexMap");
  const [size, setSize] = useState({ width: 457, height: 457 });
  return (
    <form
      className="new-board"
      onSubmit={(e) => {
        e.preventDefault();
        onCreate({ kind, name: t(`board.${kind}`), ...size });
      }}
    >
      <div className="preset-row" role="radiogroup" aria-label={t("board.kind")}>
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            className="preset"
            onClick={() => setKind(k)}
          >
            <strong>{t(`board.${k}`)}</strong>
            <span className="muted">{t(`board.${k}.hint`)}</span>
          </button>
        ))}
      </div>
      <SizePicker size={size} onChange={setSize} />
      <p className="muted">
        {t("board.sheets", { count: sheetsToPrint(size.width, size.height) })}
      </p>
      <div className="actions">
        <button type="button" className="btn" onClick={onCancel}>
          {t("common.cancel")}
        </button>
        <button type="submit" className="btn primary">
          {t("board.create")}
        </button>
      </div>
    </form>
  );
}
