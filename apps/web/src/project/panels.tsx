import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useStore } from "zustand";
import { Plus, Trash2 } from "lucide-react";
import { templateTraits, type Component, type Project } from "@ttb/core";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { formatSizeMm } from "../editor/units";
import { ComponentPreview } from "../ui/ComponentPreview";
import { Icon } from "../ui/Icon";
import { NewComponentDialog } from "./NewComponentDialog";
import { useAddResources } from "./useAddResources";

interface SectionProps {
  title: string;
  addLabel: string;
  onAdd(): void;
  empty: string;
  children: ReactNode[];
  /** Rendered after the grid, e.g. a dialog. */
  after?: ReactNode;
}

/** One group of the overview: heading with an add button, then a grid of cards. */
function OverviewSection({ title, addLabel, onAdd, empty, children, after }: SectionProps) {
  return (
    <section className="ov-section" aria-label={title}>
      <header className="ov-head">
        <h2>{title}</h2>
        <button type="button" className="btn small" onClick={onAdd}>
          <Icon of={Plus} size={14} />
          {addLabel}
        </button>
      </header>
      {children.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="ov-grid">{children}</ul>
      )}
      {after}
    </section>
  );
}

interface CardProps {
  project: Project;
  component: Component | undefined;
  href: string;
  name: string;
  meta: string;
  action?: ReactNode;
}

/** Preview of a component's face with its name and a short description. */
function OverviewCard({ project, component, href, name, meta, action }: CardProps) {
  return (
    <li className="ov-card">
      <Link to={href} className="ov-link">
        <span className="thumb ov-thumb" aria-hidden>
          {component && (
            <ComponentPreview project={project} component={component} idPrefix={`ov${href}`} />
          )}
        </span>
        <span className="ov-info">
          <strong>{name}</strong>
          <span className="muted">{meta}</span>
        </span>
      </Link>
      {action}
    </li>
  );
}

/** "63 × 88 мм · диск, ползунок": a template's size and what its content does. */
function templateMeta(template: Component, t: I18n["t"]): string {
  const size = formatSizeMm(template.width, template.height, t);
  const features = templateTraits(template).features.map((f) => t(`trait.${f}`));
  return features.length > 0 ? `${size} · ${features.join(", ")}` : size;
}

export function DecksPanel({ project }: { project: Project }) {
  const { t } = useI18n();
  const { addDeck } = useAddResources(project.id);
  const byId = new Map(project.components.map((c) => [c.id, c]));
  return (
    <OverviewSection
      title={t("project.decks")}
      addLabel={t("project.addDeck")}
      onAdd={addDeck}
      empty={t("project.noDecks")}
    >
      {project.decks.map((deck) => {
        const template = byId.get(deck.template);
        const rows = project.tables.find((x) => x.id === deck.table)?.rows.length ?? 0;
        return (
          <OverviewCard
            key={deck.id}
            project={project}
            component={template}
            href={`/p/${project.id}/d/${deck.id}`}
            name={deck.name}
            meta={t("project.cards", { rows, template: template?.name ?? "—" })}
          />
        );
      })}
    </OverviewSection>
  );
}

export function ComponentsPanel({ project }: { project: Project }) {
  const platform = usePlatform();
  const update = useStore(useProjectStore(), (s) => s.update);
  const { t } = useI18n();
  const { addComponent } = useAddResources(project.id);
  const [adding, setAdding] = useState(false);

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
    <OverviewSection
      title={t("project.components")}
      addLabel={t("project.addComponent")}
      onAdd={() => setAdding(true)}
      empty={t("project.noComponents")}
      after={
        adding && (
          <NewComponentDialog
            onPick={(choice) => {
              setAdding(false);
              addComponent(choice);
            }}
            onClose={() => setAdding(false)}
          />
        )
      }
    >
      {project.components.map((c) => (
        <OverviewCard
          key={c.id}
          project={project}
          component={c}
          href={`/p/${project.id}/c/${c.id}`}
          name={c.name}
          meta={templateMeta(c, t)}
          action={
            <button
              type="button"
              className="icon-btn ov-action"
              aria-label={t("project.deleteComponent", { name: c.name })}
              title={t("project.deleteComponent", { name: c.name })}
              onClick={() => void remove(c)}
            >
              <Icon of={Trash2} size={14} />
            </button>
          }
        />
      ))}
    </OverviewSection>
  );
}
