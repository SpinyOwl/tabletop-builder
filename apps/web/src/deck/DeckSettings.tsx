import {
  cardBack,
  findComponent,
  resolveComponent,
  type Deck,
  type Project,
  type Table,
} from "@ttb/core";
import { Section, SelectField } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import { useItemUpdate } from "../state/useItemUpdate";
import { ConditionBuilder } from "../ui/ConditionBuilder";

const NONE = "";

type OptionalKey = "templateColumn" | "countColumn";

function columnOptions(table: Table | undefined, none: string) {
  const columns = table?.columns ?? [];
  return [{ value: NONE, label: none }, ...columns.map((c) => ({ value: c.id, label: c.name }))];
}

/** Component kinds that come in decks: cards and tokens. */
const DECK_KINDS = new Set(["card", "character", "token"]);

/** The deck's back comes from its template's "Back" section; shown here read-only. */
function TemplateBack({ project, templateId }: { project: Project; templateId: string }) {
  const { t } = useI18n();
  const template = findComponent(project, templateId);
  const back = template && cardBack(project, resolveComponent(project, template));
  const name = !back
    ? t("deck.noBack")
    : back.side === "back"
      ? t("back.own")
      : back.component.name;
  return <p className="i-hint">{t("deck.backFrom", { name })}</p>;
}

interface Props {
  project: Project;
  deck: Deck;
  /** Folded under a selected card's details. */
  collapsed?: boolean;
}

/** Deck sidebar: template, table, copies and variant columns; the back is the template's. */
export function DeckSettings({ project, deck, collapsed = false }: Props) {
  const { t } = useI18n();
  const edit = useItemUpdate("decks", deck.id);
  const table = project.tables.find((x) => x.id === deck.table);
  const cards = project.components.filter((c) => DECK_KINDS.has(c.kind));
  const cardOptions = cards.map((c) => ({ value: c.id, label: c.name }));
  const setOptional = (key: OptionalKey) => (value: string) =>
    edit((d) => {
      if (value === NONE) Reflect.deleteProperty(d, key);
      else d[key] = value;
    });

  return (
    <div className="inspector">
      <Section title={t("deck.settings")} defaultOpen={!collapsed}>
        <SelectField
          label={t("deck.template")}
          value={deck.template}
          options={cardOptions}
          onChange={(v) => edit((d) => void (d.template = v))}
        />
        <SelectField
          label={t("deck.table")}
          value={deck.table}
          options={project.tables.map((x) => ({ value: x.id, label: x.name }))}
          onChange={(v) =>
            edit((d) => {
              d.table = v;
              delete d.countColumn;
              delete d.templateColumn;
            })
          }
        />
        <SelectField
          label={t("deck.countColumn")}
          value={deck.countColumn ?? NONE}
          options={columnOptions(table, t("deck.oneCopy"))}
          onChange={setOptional("countColumn")}
        />
        <SelectField
          label={t("deck.variantColumn")}
          value={deck.templateColumn ?? NONE}
          options={columnOptions(table, t("deck.sameTemplate"))}
          onChange={setOptional("templateColumn")}
        />
        <TemplateBack project={project} templateId={deck.template} />
      </Section>
      <Section title={t("deck.filter")} defaultOpen={!collapsed}>
        <ConditionBuilder
          value={
            deck.filter?.kind === "when" || deck.filter?.kind === "expr" ? deck.filter : undefined
          }
          fields={(table?.columns ?? []).map((c) => ({
            name: c.name,
            numeric: c.type === "number",
          }))}
          onChange={(filter) =>
            edit((d) => {
              if (filter) d.filter = filter;
              else delete d.filter;
            })
          }
        />
      </Section>
    </div>
  );
}
