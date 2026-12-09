import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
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
import { exportProjectFile } from "../state/files";
import { KindShape } from "../ui/KindShape";

const ADDABLE: readonly ComponentKind[] = ["card", "character", "board", "token"];

export function ProjectPage() {
  const { projectId = "" } = useParams();
  const platform = usePlatform();
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project);
  const { t } = useI18n();
  const [missingId, setMissingId] = useState<string | null>(null);
  const missing = missingId === projectId;

  useEffect(() => {
    let alive = true;
    void platform.projects.load(projectId).then((p) => {
      if (!alive) return;
      if (p) store.getState().open(p);
      else setMissingId(projectId);
    });
    return () => {
      alive = false;
      store.getState().close();
    };
  }, [platform, projectId, store]);

  if (missing) {
    return (
      <div className="page">
        <p>{t("project.notFound")}</p>
        <Link to="/">{t("project.toLibrary")}</Link>
      </div>
    );
  }
  if (!project || project.id !== projectId) {
    return <div className="page muted">{t("common.loading")}</div>;
  }
  return <ProjectOverview project={project} />;
}

function ProjectOverview({ project }: { project: Project }) {
  const platform = usePlatform();
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const status = useStore(store, (s) => s.status);
  const { t } = useI18n();

  const addComponent = (kind: ComponentKind) =>
    update((d) => {
      d.components.push(createComponent(kind, { name: t(`kind.${kind}`) }));
    });

  const removeComponent = async (c: Component) => {
    if (!(await platform.dialogs.confirm(t("project.confirmDeleteComponent", { name: c.name }))))
      return;
    update((d) => {
      d.components = d.components.filter((x) => x.id !== c.id);
      d.decks = d.decks.filter((x) => x.template !== c.id);
    });
  };

  const byId = new Map(project.components.map((c) => [c.id, c]));

  return (
    <div className="page">
      <section className="page-head">
        <div className="grow">
          <Link to="/" className="crumb">
            ← {t("project.toLibrary")}
          </Link>
          <input
            className="title-input"
            aria-label={t("common.name")}
            value={project.name}
            onChange={(e) => update((d) => void (d.name = e.target.value))}
          />
        </div>
        <div className="toolbar">
          <span className="save-status mono muted" aria-live="polite">
            {t(`save.${status}`)}
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => exportProjectFile(platform, project)}
          >
            {t("library.export")}
          </button>
        </div>
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>{t("project.decks")}</h2>
          <button
            type="button"
            className="btn small"
            onClick={() =>
              update((d) => void addStarterDeck(d, `${t("preset.deck")} ${d.decks.length + 1}`))
            }
          >
            + {t("project.addDeck")}
          </button>
        </header>
        {project.decks.length === 0 ? (
          <p className="muted">{t("project.noDecks")}</p>
        ) : (
          <ul className="rows">
            {project.decks.map((deck) => {
              const tpl = byId.get(deck.template);
              const table = project.tables.find((x) => x.id === deck.table);
              return (
                <li key={deck.id} className="row">
                  {tpl && <KindShape width={tpl.width} height={tpl.height} radius={tpl.radius} />}
                  <div className="grow">
                    <strong>{deck.name}</strong>
                    <div className="muted">
                      {t("project.cards", {
                        rows: table?.rows.length ?? 0,
                        template: tpl?.name ?? "—",
                      })}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>{t("project.components")}</h2>
          <div className="toolbar">
            {ADDABLE.map((k) => (
              <button key={k} type="button" className="btn small" onClick={() => addComponent(k)}>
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
              <li key={c.id} className="row">
                <KindShape width={c.width} height={c.height} radius={c.radius} />
                <div className="grow">
                  <strong>{c.name}</strong>
                  <div className="muted mono">
                    {t(`kind.${c.kind}`)} · {c.width} × {c.height} mm
                  </div>
                </div>
                <button
                  type="button"
                  className="btn small danger"
                  onClick={() => removeComponent(c)}
                >
                  {t("common.delete")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>{t("project.resources")}</h2>
        </header>
        <dl className="stats">
          <div>
            <dt>{t("project.tables")}</dt>
            <dd>{project.tables.length}</dd>
          </div>
          <div>
            <dt>{t("project.variables")}</dt>
            <dd>{Object.keys(project.variables).length}</dd>
          </div>
          <div>
            <dt>{t("project.icons")}</dt>
            <dd>{project.icons.length}</dd>
          </div>
          <div>
            <dt>{t("project.assets")}</dt>
            <dd>{project.assets.length}</dd>
          </div>
          <div>
            <dt>{t("project.printProfiles")}</dt>
            <dd>{project.printProfiles.length}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
