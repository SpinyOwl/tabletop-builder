import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type { Deck, Project } from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { Slot } from "../workbench/slots";
import { CardTile } from "./CardTile";
import { useCardCaptions } from "./useCardCaptions";
import { DeckSettings } from "./DeckSettings";
import { useDeckView } from "./useDeckView";

const today = () => new Date().toISOString().slice(0, 10);

function DeckView({ project, deck }: { project: Project; deck: Deck }) {
  const { t } = useI18n();
  const { req, choose, table, cards } = useDeckView(project, deck);
  const base = useRenderContext(project, "d");
  const captionOf = useCardCaptions(cards, table, req);
  const [params] = useSearchParams();
  const focused = Number(params.get("card")) || undefined;
  const scope = useMemo(
    () => ({ project, table, total: cards.length, date: today(), req }),
    [project, table, cards.length, req],
  );

  return (
    <div className="deck-view">
      <div className="etool" role="toolbar" aria-label={t("deck.tools")}>
        <LocaleSwitch locales={project.locales} value={req.locale} onChange={choose} />
        <span className="grow" />
        <span className="muted">
          {t("deck.count", { cards: cards.length, rows: table?.rows.length ?? 0 })}
        </span>
      </div>
      <div className="deck-scroll">
        {cards.length === 0 ? (
          <p className="muted deck-empty">{t("deck.empty")}</p>
        ) : (
          <ul className="deck-grid">
            {cards.map((card) => (
              <CardTile
                key={`${card.row.id}:${card.copy}`}
                card={card}
                caption={captionOf(card)}
                base={base}
                scope={scope}
                focused={card.index === focused}
              />
            ))}
          </ul>
        )}
      </div>
      <Slot name="properties">
        <DeckSettings project={project} deck={deck} />
      </Slot>
    </div>
  );
}

/** A deck of the project in its own tab: its settings and every card it makes. */
export function DeckPage() {
  const { projectId = "", deckId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const deck = project.decks.find((x) => x.id === deckId);
  if (!deck) {
    return (
      <div className="page">
        <p>{t("deck.notFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <DeckView project={project} deck={deck} />;
}
