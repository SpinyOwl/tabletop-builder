import { Link } from "react-router";
import { useStore } from "zustand";
import {
  addStarterDeck,
  createComponent,
  type Component,
  type ComponentKind,
  type Project,
} from "@ttb/core";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useI18n } from "../i18n/useI18n";
import { KindShape } from "../ui/KindShape";

const ADDABLE: readonly ComponentKind[] = ["card", "character", "board", "token"];

export function DecksPanel({ project }: { project: Project }) {
  const update = useStore(useProjectStore(), (s) => s.update);
  const { t } = useI18n();
  const byId = new Map(project.components.map((c) => [c.id, c]));
  const addDeck = () =>
    update((d) => void addStarterDeck(d, `${t("preset.deck")} ${d.decks.length + 1}`));

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>{t("project.decks")}</h2>
        <button type="button" className="btn small" onClick={addDeck}>
          + {t("project.addDeck")}
        </button>
      </header>
      {project.decks.length === 0 ? (
        <p className="muted">{t("project.noDecks")}</p>
      ) : (
        <ul className="rows">
          {project.decks.map((deck) => {
            const tpl = byId.get(deck.template);
            const rows = project.tables.find((x) => x.id === deck.table)?.rows.length ?? 0;
            return (
              <li key={deck.id} className="row">
                {tpl && <KindShape width={tpl.width} height={tpl.height} radius={tpl.radius} />}
                <div className="grow">
                  <Link to={`/p/${project.id}/c/${deck.template}`} className="item-link">
                    {deck.name}
                  </Link>
                  <div className="muted">
                    {t("project.cards", { rows, template: tpl?.name ?? "—" })}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function ComponentsPanel({ project }: { project: Project }) {
  const platform = usePlatform();
  const update = useStore(useProjectStore(), (s) => s.update);
  const { t } = useI18n();

  const add = (kind: ComponentKind) =>
    update((d) => void d.components.push(createComponent(kind, { name: t(`kind.${kind}`) })));

  const remove = async (c: Component) => {
    const ok = await platform.dialogs.confirm(
      t("project.confirmDeleteComponent", { name: c.name }),
    );
    if (!ok) return;
    update((d) => {
      d.components = d.components.filter((x) => x.id !== c.id);
      d.decks = d.decks.filter((x) => x.template !== c.id);
    });
  };

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>{t("project.components")}</h2>
        <div className="toolbar">
          {ADDABLE.map((k) => (
            <button key={k} type="button" className="btn small" onClick={() => add(k)}>
              + {t(`kind.${k}`)}
            </button>
          ))}
        </div>
      </header>
      {project.components.length === 0 ? (
        <p className="muted">{t("project.noComponents")}</p>
      ) : (
        <ul className="rows">
          {project.components.map((c) => (
            <ComponentRow
              key={c.id}
              component={c}
              href={`/p/${project.id}/c/${c.id}`}
              onDelete={() => remove(c)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface ComponentRowProps {
  component: Component;
  href: string;
  onDelete(): void;
}

function ComponentRow({ component: c, href, onDelete }: ComponentRowProps) {
  const { t } = useI18n();
  return (
    <li className="row">
      <KindShape width={c.width} height={c.height} radius={c.radius} />
      <div className="grow">
        <Link to={href} className="item-link">
          {c.name}
        </Link>
        <div className="muted mono">
          {t(`kind.${c.kind}`)} · {c.width} × {c.height} mm
        </div>
      </div>
      <button type="button" className="btn small danger" onClick={onDelete}>
        {t("common.delete")}
      </button>
    </li>
  );
}

export function ResourcesPanel({ project }: { project: Project }) {
  const { t } = useI18n();
  const stats = [
    [t("project.tables"), project.tables.length],
    [t("project.variables"), Object.keys(project.variables).length],
    [t("project.icons"), project.icons.length],
    [t("project.assets"), project.assets.length],
    [t("project.printProfiles"), project.printProfiles.length],
  ] as const;
  return (
    <section className="panel">
      <header className="panel-head">
        <h2>{t("project.resources")}</h2>
      </header>
      <dl className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
