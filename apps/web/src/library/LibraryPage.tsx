import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { createProject, type ProjectPreset } from "@ttb/core";
import type { ProjectSummary } from "@ttb/platform";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useI18n } from "../i18n/useI18n";
import { exportProjectFile, pickAndImport } from "../state/files";
import { formatDate } from "../ui/format";
import { Toast } from "../ui/Toast";
import { NewProjectDialog } from "./NewProjectDialog";
import { PRESETS } from "./presets";

export function LibraryPage() {
  const platform = usePlatform();
  const store = useProjectStore();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [creating, setCreating] = useState<ProjectPreset | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const refresh = useCallback(() => {
    void platform.projects.list().then(setProjects);
  }, [platform]);
  // Leaving a project: flush its pending autosave before listing.
  useEffect(() => {
    void store.getState().close().then(refresh);
  }, [store, refresh]);

  const create = async (name: string, preset: ProjectPreset) => {
    const project = createProject(name, preset);
    await platform.projects.save(project);
    navigate(`/p/${project.id}`);
  };

  const importFiles = async () => {
    try {
      const results = await pickAndImport(platform);
      const last = results.at(-1);
      if (!last) return;
      setToast(
        last.missing.length
          ? t("library.importedMissing", { name: last.project.name, count: last.missing.length })
          : t("library.imported", { name: last.project.name }),
      );
      refresh();
    } catch (e) {
      setToast(t("library.importFailed", { error: (e as Error).message }));
    }
  };

  const remove = async (p: ProjectSummary) => {
    if (!(await platform.dialogs.confirm(t("library.confirmDelete", { name: p.name })))) return;
    await platform.projects.remove(p.id);
    refresh();
  };

  const download = async (p: ProjectSummary) => {
    const project = await platform.projects.load(p.id);
    if (project) await exportProjectFile(platform, project);
  };

  return (
    <div className="page">
      <section className="page-head">
        <div>
          <h1>{t("library.title")}</h1>
          <p className="muted">{t("app.tagline")}</p>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={importFiles}>
            {t("library.import")}
          </button>
          <button type="button" className="btn primary" onClick={() => setCreating("deck")}>
            + {t("library.new")}
          </button>
        </div>
      </section>

      {projects === null ? (
        <p className="muted">{t("common.loading")}</p>
      ) : projects.length === 0 ? (
        <section className="empty">
          <p>{t("library.empty")}</p>
          <div className="preset-row">
            {PRESETS.filter((p) => p !== "blank").map((p) => (
              <button key={p} type="button" className="preset" onClick={() => setCreating(p)}>
                <strong>{t(`preset.${p}`)}</strong>
                <span className="muted">{t(`preset.${p}.hint`)}</span>
              </button>
            ))}
            <button type="button" className="preset" onClick={() => create("Demo", "deck")}>
              <strong>{t("library.demo")}</strong>
              <span className="muted">Spellcraft</span>
            </button>
          </div>
        </section>
      ) : (
        <ul className="tiles">
          {projects.map((p) => (
            <li key={p.id} className="tile">
              <Link to={`/p/${p.id}`} className="tile-main">
                <strong>{p.name}</strong>
                <span className="muted">
                  {t("library.counts", { components: p.components, decks: p.decks })}
                </span>
                <span className="muted mono">
                  {t("library.updated", { date: formatDate(p.updatedAt, locale) })}
                </span>
              </Link>
              <div className="tile-actions">
                <button type="button" className="btn small" onClick={() => download(p)}>
                  {t("library.export")}
                </button>
                <button type="button" className="btn small danger" onClick={() => remove(p)}>
                  {t("common.delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <NewProjectDialog
          initialPreset={creating}
          onCreate={create}
          onClose={() => setCreating(null)}
        />
      )}
      {toast && <Toast message={toast} onDone={clearToast} />}
    </div>
  );
}
