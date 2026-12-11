import { useRef, useState } from "react";
import { ChevronDown, Layers, LayoutGrid, SlidersHorizontal } from "lucide-react";
import type { Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import type { DeckViewPrefs } from "./deckViewPrefs";
import { CardSizeSlider } from "./CardSizeSlider";

interface ColumnPickProps {
  label: string;
  none: string;
  table: Table | undefined;
  value: string | null;
  onChange(value: string | null): void;
}

/** "<label>" over a column picker with a "none" first option. */
function ColumnPick({ label, none, table, value, onChange }: ColumnPickProps) {
  return (
    <label className="deck-view-field">
      <span className="muted">{label}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{none}</option>
        {table?.columns.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

interface Props {
  table: Table | undefined;
  prefs: DeckViewPrefs;
  onPrefs(patch: Partial<DeckViewPrefs>): void;
}

/** «View ▾»: groups, order, stacked copies and card size — the tab's look, not the print. */
export function DeckViewMenu({ table, prefs, onPrefs }: Props) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  useDismiss(root, anchor !== null, () => setAnchor(null));
  const copies = (stacked: boolean, label: string, icon: typeof Layers) => (
    <button
      type="button"
      aria-pressed={prefs.stacked === stacked}
      onClick={() => onPrefs({ stacked })}
    >
      <Icon of={icon} size={14} />
      {label}
    </button>
  );
  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className="btn small"
        aria-label={t("deck.view")}
        title={t("deck.view")}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget.getBoundingClientRect())}
      >
        <Icon of={SlidersHorizontal} size={14} />
        {t("deck.view")}
        <Icon of={ChevronDown} size={12} />
      </button>
      {anchor && (
        <div
          className="deck-view-pop"
          role="dialog"
          aria-label={t("deck.view")}
          style={{ left: anchor.left, top: anchor.bottom + 4 }}
        >
          <ColumnPick
            label={t("deck.groupBy")}
            none={t("deck.noGroups")}
            table={table}
            value={prefs.groupBy}
            onChange={(groupBy) => onPrefs({ groupBy })}
          />
          <ColumnPick
            label={t("deck.sortBy")}
            none={t("deck.deckOrder")}
            table={table}
            value={prefs.sortBy}
            onChange={(sortBy) => onPrefs({ sortBy })}
          />
          <div className="deck-view-field">
            <span className="muted">{t("deck.copies")}</span>
            <div className="seg" role="group" aria-label={t("deck.copies")}>
              {copies(true, t("deck.stackedShort"), Layers)}
              {copies(false, t("deck.separateShort"), LayoutGrid)}
            </div>
          </div>
          <label className="deck-view-field">
            <span className="muted">{t("deck.size")}</span>
            <CardSizeSlider size={prefs.size} onSize={(size) => onPrefs({ size })} />
          </label>
          <p className="muted deck-view-note">{t("deck.viewNote")}</p>
        </div>
      )}
    </div>
  );
}
