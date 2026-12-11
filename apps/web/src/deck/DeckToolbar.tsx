import { Hand, Layers, LayoutGrid, Search, TriangleAlert, ZoomIn } from "lucide-react";
import type { LocaleRequest, Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { CARD_SIZE, type DeckSide, type DeckViewPrefs } from "./deckViewPrefs";
import type { DeckFilter } from "./useArrangedDeck";

const SIDES: readonly DeckSide[] = ["face", "back", "both"];

interface Props {
  project: Project;
  table: Table | undefined;
  filter: DeckFilter;
  req: LocaleRequest;
  onLocale(code: string): void;
  prefs: DeckViewPrefs;
  onPrefs(patch: Partial<DeckViewPrefs>): void;
  /** «Deal a hand»; left out while the deck has no cards. */
  onDeal: (() => void) | undefined;
}

interface ColumnPickProps {
  label: string;
  none: string;
  table: Table | undefined;
  value: string | null;
  onChange(value: string | null): void;
}

/** A compact column picker: "<label>: <column>" with a "none" first option. */
function ColumnPick({ label, none, table, value, onChange }: ColumnPickProps) {
  return (
    <label className="deck-pick">
      <span className="muted tb-label-late">{label}</span>
      <select
        aria-label={label}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      >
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

/** «Only cards with problems», offered while some card has one. */
function ProblemsToggle({ filter }: { filter: DeckFilter }) {
  const { t } = useI18n();
  if (filter.flagged === 0 && !filter.onlyProblems) return null;
  const label = t("deck.onlyProblems", { count: filter.flagged });
  return (
    <button
      type="button"
      className="btn small deck-problems-toggle"
      aria-pressed={filter.onlyProblems}
      title={label}
      onClick={() => filter.setOnlyProblems(!filter.onlyProblems)}
    >
      <Icon of={TriangleAlert} size={14} />
      {label}
    </button>
  );
}

/** Deck tab tool bar: search, order, groups, language, side, stacks, dealing and card size. */
export function DeckToolbar(props: Props) {
  const { project, table, filter, req, onLocale, prefs, onPrefs, onDeal } = props;
  const { t } = useI18n();
  return (
    <div
      className="etool deck-toolbar"
      role="toolbar"
      aria-label={t("deck.tools")}
      data-tour="deck-tools"
    >
      <label className="deck-find">
        <Icon of={Search} size={14} />
        <input
          type="search"
          value={filter.query}
          placeholder={t("deck.find")}
          aria-label={t("deck.find")}
          onChange={(e) => filter.setQuery(e.target.value)}
        />
      </label>
      <ProblemsToggle filter={filter} />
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
      <span className="deck-vsep" />
      <LocaleSwitch locales={project.locales} value={req.locale} onChange={onLocale} />
      <div className="seg" role="group" aria-label={t("editor.side")}>
        {SIDES.map((side) => (
          <button
            key={side}
            type="button"
            aria-pressed={prefs.side === side}
            onClick={() => onPrefs({ side })}
          >
            {t(`side.${side}`)}
          </button>
        ))}
      </div>
      <div className="seg" role="group" aria-label={t("deck.copies")}>
        <button
          type="button"
          className="tool"
          aria-pressed={prefs.stacked}
          title={t("deck.stacked")}
          aria-label={t("deck.stacked")}
          onClick={() => onPrefs({ stacked: true })}
        >
          <Icon of={Layers} />
        </button>
        <button
          type="button"
          className="tool"
          aria-pressed={!prefs.stacked}
          title={t("deck.separate")}
          aria-label={t("deck.separate")}
          onClick={() => onPrefs({ stacked: false })}
        >
          <Icon of={LayoutGrid} />
        </button>
      </div>
      <button
        type="button"
        className="btn small"
        disabled={!onDeal}
        aria-label={t("deck.dealHand")}
        title={t("deck.dealHand")}
        onClick={onDeal}
      >
        <Icon of={Hand} size={14} />
        <span className="tb-label">{t("deck.dealHand")}</span>
      </button>
      <span className="grow" />
      <span className="size-icon" title={t("deck.size")} aria-hidden>
        <Icon of={ZoomIn} size={14} />
      </span>
      <input
        className="deck-size"
        type="range"
        min={CARD_SIZE.min}
        max={CARD_SIZE.max}
        step={CARD_SIZE.step}
        value={prefs.size}
        aria-label={t("deck.size")}
        title={t("deck.sizeHint")}
        onChange={(e) => onPrefs({ size: Number(e.target.value) })}
      />
    </div>
  );
}
