import { ExternalLink, Hand, Search, Table2, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router";
import type { LocaleRequest, Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { useTabs } from "../workbench/tabsStore";
import type { DeckSide, DeckViewPrefs } from "./deckViewPrefs";
import { DeckViewMenu } from "./DeckViewMenu";
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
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

/** "Table ↗": opens the deck's table in its tab. */
function TableLink({ project, table }: { project: Project; table: Table | undefined }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  if (!table) return null;
  const path = `t/${table.id}`;
  return (
    <a
      className="deck-table-link"
      href={`/p/${project.id}/${path}`}
      title={t("deck.openTable")}
      onClick={(e) => {
        e.preventDefault();
        useTabs.getState().open(path, false);
        void navigate(`/p/${project.id}/${path}`);
      }}
    >
      <Icon of={Table2} size={14} />
      <span className="tb-label">{table.name}</span>
      <Icon of={ExternalLink} size={12} />
    </a>
  );
}

/** Deck tab tool bar: search, view options, language, side, dealing and the table link. */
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
      <ToolbarOverflow>
        <ProblemsToggle filter={filter} />
        <DeckViewMenu table={table} prefs={prefs} onPrefs={onPrefs} />
        <span className="deck-vsep" />
        <LocaleSwitch locales={project.locales} value={req.locale} onChange={onLocale} labelled />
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
      </ToolbarOverflow>
      <TableLink project={project} table={table} />
    </div>
  );
}
