import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { FolderOpen, Plus } from "lucide-react";
import { createProject, type ProjectPreset } from "@ttb/core";
import type { ProjectSummary } from "@ttb/platform";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useI18n } from "../i18n/useI18n";
import { exportProjectFile, pickAndImport } from "../state/files";
import { Icon } from "../ui/Icon";
import { Toast } from "../ui/Toast";
import { NewProjectDialog } from "./NewProjectDialog";
import { PresetList } from "./PresetList";
import { ProjectCard } from "./ProjectCard";

export function LibraryPage() {
  const platform = usePlatform();
  const store = useProjectStore();
  const navigate = useNavigate();
  const { t } = useI18n();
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
        <h1 className="grow">{t("library.title")}</h1>
        <button type="button" className="btn" onClick={importFiles}>
          <Icon of={FolderOpen} size={14} />
          {t("library.import")}
        </button>
        <button type="button" className="btn primary" onClick={() => setCreating("deck")}>
          <Icon of={Plus} size={14} />
          {t("library.new")}
        </button>
      </section>

      {projects === null ? (
        <p className="muted">{t("common.loading")}</p>
      ) : projects.length === 0 ? (
        <p className="muted">{t("library.empty")}</p>
      ) : (
        <ul className="pgrid">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} onDownload={download} onDelete={remove} />
          ))}
        </ul>
      )}

      <PresetList onPreset={setCreating} onDemo={() => create("Demo", "deck")} />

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
