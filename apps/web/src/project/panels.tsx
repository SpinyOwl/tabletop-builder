import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useStore } from "zustand";
import { Plus, Trash2, type LucideIcon } from "lucide-react";
import { templateTraits, type Template, type Project } from "@ttb/core";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { formatSizeMm } from "../editor/units";
import { TemplatePreview } from "../ui/TemplatePreview";
import { Icon } from "../ui/Icon";
import { NewTemplateDialog } from "./NewTemplateDialog";
import { useAddResources } from "./useAddResources";
import { NewDeckDialog } from "./NewDeckDialog";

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
export function OverviewSection({ title, addLabel, onAdd, empty, children, after }: SectionProps) {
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
  /** Shown as the preview; without one the card shows `icon`. */
  template?: Template | undefined;
  icon?: LucideIcon;
  href: string;
  name: string;
  meta: string;
  action?: ReactNode;
}

/** Preview of a template's face (or an icon) with its name and a short description. */
export function OverviewCard({ project, template, icon, href, name, meta, action }: CardProps) {
  return (
    <li className="ov-card">
      <Link to={href} className="ov-link">
        <span className="thumb ov-thumb" aria-hidden>
          {template ? (
            <TemplatePreview project={project} template={template} idPrefix={`ov${href}`} />
          ) : (
            icon && <Icon of={icon} size={32} />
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
function templateMeta(template: Template, t: I18n["t"]): string {
  const size = formatSizeMm(template.width, template.height, t);
  const features = templateTraits(template).features.map((f) => t(`trait.${f}`));
  return features.length > 0 ? `${size} · ${features.join(", ")}` : size;
}

export function DecksPanel({ project }: { project: Project }) {
  const { t } = useI18n();
  const { addDeck } = useAddResources(project.id);
  const [isAdding, setAdding] = useState(false);
  const byId = new Map(project.templates.map((c) => [c.id, c]));
  return (
    <OverviewSection
      title={t("tree.section.build")}
      addLabel={t("project.addDeck")}
      onAdd={() => setAdding(true)}
      empty={t("project.noDecks")}
      after={
        isAdding && (
          <NewDeckDialog
            project={project}
            onCreate={(choice) => {
              setAdding(false);
              addDeck(choice);
            }}
            onClose={() => setAdding(false)}
          />
        )
      }
    >
      {project.decks.map((deck) => {
        const template = byId.get(deck.template);
        const rows = project.tables.find((x) => x.id === deck.table)?.rows.length ?? 0;
        return (
          <OverviewCard
            key={deck.id}
            project={project}
            template={template}
            href={`/p/${project.id}/d/${deck.id}`}
            name={deck.name}
            meta={t("project.cards", { rows, template: template?.name ?? "—" })}
          />
        );
      })}
    </OverviewSection>
  );
}

export function TemplatesPanel({ project }: { project: Project }) {
  const platform = usePlatform();
  const update = useStore(useProjectStore(), (s) => s.update);
  const { t } = useI18n();
  const { addTemplate } = useAddResources(project.id);
  const [isAdding, setAdding] = useState(false);

  const remove = async (c: Template) => {
    const ok = await platform.dialogs.confirm(t("project.confirmDeleteTemplate", { name: c.name }));
    if (!ok) return;
    update((d) => {
      d.templates = d.templates.filter((x) => x.id !== c.id);
      d.decks = d.decks.filter((x) => x.template !== c.id);
    });
  };

  return (
    <OverviewSection
      title={t("tree.section.templates")}
      addLabel={t("project.addTemplate")}
      onAdd={() => setAdding(true)}
      empty={t("project.noTemplates")}
      after={
        isAdding && (
          <NewTemplateDialog
            onPick={(choice) => {
              setAdding(false);
              addTemplate(choice);
            }}
            onClose={() => setAdding(false)}
          />
        )
      }
    >
      {project.templates.map((c) => (
        <OverviewCard
          key={c.id}
          project={project}
          template={c}
          href={`/p/${project.id}/c/${c.id}`}
          name={c.name}
          meta={templateMeta(c, t)}
          action={
            <button
              type="button"
              className="icon-btn ov-action"
              aria-label={t("project.deleteTemplate", { name: c.name })}
              title={t("project.deleteTemplate", { name: c.name })}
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
