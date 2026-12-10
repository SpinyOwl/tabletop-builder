import { useNavigate, useParams } from "react-router";
import { setProjectText, type Project, type ProjectText } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { languageName } from "../i18n/languageName";
import type { MessageKey } from "../i18n/messages";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { UntranslatedChip } from "../table/UntranslatedChip";
import { useTabs } from "../workbench/tabsStore";
import { sourcePath } from "./sourcePath";
import { TranslationList } from "./TranslationList";
import { TranslationsCsv } from "./TranslationsCsv";
import { useTranslationsView, type TranslationsView } from "./useTranslationsView";

function LanguageSelect(props: {
  label: string;
  locales: readonly string[];
  value: string;
  onChange(code: string): void;
}) {
  const { locale: ui } = useI18n();
  return (
    <label className="tr-lang">
      <span className="muted">{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {props.locales.map((code) => (
          <option key={code} value={code}>
            {languageName(code, ui)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Toolbar({ project, view }: { project: Project; view: TranslationsView }) {
  const { t } = useI18n();
  return (
    <div className="etool" role="toolbar" aria-label={t("translations.tools")}>
      <LanguageSelect
        label={t("translations.source")}
        locales={project.locales}
        value={view.source}
        onChange={view.setSource}
      />
      <LanguageSelect
        label={t("translations.target")}
        locales={project.locales}
        value={view.target}
        onChange={view.setTarget}
      />
      <UntranslatedChip
        count={view.missing}
        active={view.onlyMissing}
        onToggle={view.toggleMissing}
      />
      <input
        type="search"
        className="tr-search"
        aria-label={t("translations.search")}
        placeholder={t("translations.search")}
        value={view.query}
        onChange={(e) => view.setQuery(e.target.value)}
      />
      <span className="grow" />
      <span className="muted">
        {t("translations.count", { shown: view.shown.length, total: view.texts.length })}
      </span>
      <TranslationsCsv project={project} />
    </div>
  );
}

function emptyNote(project: Project, view: TranslationsView): MessageKey | undefined {
  if (view.texts.length === 0) return "translations.empty";
  if (project.locales.length < 2) return "translations.oneLanguage";
  if (view.shown.length === 0) return "translations.nothingFound";
  return undefined;
}

function TranslationsView({ project }: { project: Project }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const store = useProjectStore();
  const view = useTranslationsView(project);
  const note = emptyNote(project, view);
  const open = (text: ProjectText) => {
    const path = sourcePath(text.place);
    useTabs.getState().open(path.split("?")[0]!, false);
    void navigate(`/p/${project.id}/${path}`);
  };
  const write = (text: ProjectText, value: string) =>
    store.getState().update((draft) => setProjectText(draft, text.place, view.target, value));

  return (
    <div className="table-view">
      <Toolbar project={project} view={view} />
      {note && <p className="muted tr-note">{t(note)}</p>}
      {view.shown.length > 0 && (
        <TranslationList
          texts={view.shown}
          source={view.source}
          target={view.target}
          onOpen={open}
          onWrite={write}
        />
      )}
    </div>
  );
}

/** Every translatable text of the project in one tab (S13): source → translation. */
export function TranslationsPage() {
  const { projectId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  return <TranslationsView project={project} />;
}
