import { useStore } from "zustand";
import { Tag, Trash2 } from "lucide-react";
import type { Keyword, Project } from "@ttb/core";
import { languageName } from "../i18n/languageName";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { Icon } from "../ui/Icon";
import { LocaleInputs } from "./LocaleInputs";
import { NewNameForm } from "./NewNameForm";
import { ResourceEmpty, ResourceTabLayout } from "./ResourceTabLayout";
import { withLocaleValue } from "./variableValue";

const DEFAULT_COLOR = "#1b1b1f";

type EditKeyword = (index: number, edit: (keyword: Keyword) => void) => void;

/** Rules terms styled the same on every card: {{keyword:Name}}. */
export function KeywordsSection({ project }: { project: Project }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const update = useStore(store, (s) => s.update);
  const edit: EditKeyword = (i, change) => update((d) => change(d.keywords[i]!));
  const isNew = (name: string) =>
    name.trim() !== "" && !project.keywords.some((k) => k.name === name.trim());
  return (
    <ResourceTabLayout
      title={t("res.keywords")}
      hint={t("res.keywordsHint")}
      count={project.keywords.length}
      tools={
        <NewNameForm
          label={t("res.newKeyword")}
          placeholder="Haste"
          submitLabel={t("res.addKeyword")}
          accepts={isNew}
          onAdd={(name) =>
            update(
              (d) => void d.keywords.push({ name: name.trim(), names: {}, style: { bold: true } }),
            )
          }
        />
      }
    >
      {project.keywords.length === 0 && <ResourceEmpty icon={Tag} text={t("res.noKeywords")} />}
      <ul className="res-list">
        {project.keywords.map((k, i) => (
          <KeywordRow key={k.name} project={project} keyword={k} index={i} edit={edit} />
        ))}
      </ul>
    </ResourceTabLayout>
  );
}

interface RowProps {
  project: Project;
  keyword: Keyword;
  index: number;
  edit: EditKeyword;
}

/** The keyword's name in every other project language; empty = its own name. */
function KeywordNames({ project, keyword: k, index, edit }: RowProps) {
  const { t, locale: ui } = useI18n();
  const others = project.locales.filter((l) => l !== project.defaultLocale);
  if (others.length === 0) return null;
  const rename = (locale: string, raw: string) =>
    edit(index, (d) => {
      const { [locale]: _, ...rest } = d.names;
      d.names = raw.trim() ? { ...rest, [locale]: raw.trim() } : rest;
    });
  return (
    <div className="res-values">
      {others.map((locale) => {
        const label = t("res.keywordName", { lang: languageName(locale, ui) });
        return (
          <label key={locale} className="res-value" title={label}>
            <span className="mono muted">{locale}</span>
            <input
              aria-label={`${label}: ${k.name}`}
              placeholder={k.name}
              value={k.names[locale] ?? ""}
              onChange={(e) => rename(locale, e.target.value)}
            />
          </label>
        );
      })}
    </div>
  );
}

function KeywordRow({ project, keyword: k, index, edit }: RowProps) {
  const { t } = useI18n();
  const update = useStore(useProjectStore(), (s) => s.update);
  const remove = () => update((d) => void d.keywords.splice(index, 1));
  return (
    <li className="res-row res-row-keyword">
      <code>{`{{keyword:${k.name}}}`}</code>
      <div className="toolbar">
        <label className="f-check" title={t("res.bold")}>
          <input
            type="checkbox"
            checked={!!k.style.bold}
            onChange={(e) => edit(index, (d) => void (d.style.bold = e.target.checked))}
          />
          <b>B</b>
        </label>
        <label className="f-check" title={t("res.italic")}>
          <input
            type="checkbox"
            checked={!!k.style.italic}
            onChange={(e) => edit(index, (d) => void (d.style.italic = e.target.checked))}
          />
          <i>I</i>
        </label>
        <input
          type="color"
          aria-label={`${t("res.color")} ${k.name}`}
          value={k.style.color ?? DEFAULT_COLOR}
          onChange={(e) => edit(index, (d) => void (d.style.color = e.target.value))}
        />
      </div>
      <KeywordNames project={project} keyword={k} index={index} edit={edit} />
      <LocaleInputs
        label={`${t("res.reminder")} ${k.name}`}
        locales={project.locales}
        value={k.reminder}
        onChange={(locale, raw) =>
          edit(index, (d) => void (d.reminder = withLocaleValue(d.reminder, raw, locale, project)))
        }
      />
      <button
        type="button"
        className="icon-btn"
        title={t("common.delete")}
        aria-label={t("common.delete")}
        onClick={remove}
      >
        <Icon of={Trash2} size={14} />
      </button>
    </li>
  );
}
