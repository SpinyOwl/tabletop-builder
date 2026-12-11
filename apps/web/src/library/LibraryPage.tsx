import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { FileArchive, FolderOpen, Plus } from "lucide-react";
import { createProject, type Project, type ProjectPreset } from "@ttb/core";
import type { ProjectSummary } from "@ttb/platform";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useI18n } from "../i18n/useI18n";
import { exportProjectFile, pickAndImport } from "../state/files";
import { useProjectFolders } from "../state/folderLinks";
import { Icon } from "../ui/Icon";
import { Toast } from "../ui/Toast";
import { NewProjectDialog } from "./NewProjectDialog";
import { LibraryFooter } from "./LibraryFooter";
import { buildDemoProject } from "./demoProject";
import { PresetList } from "./PresetList";
import { useFolderActions } from "./useFolderActions";
import { ProjectCard } from "./ProjectCard";
import { RecentFolders } from "./RecentFolders";
import { TourWelcome } from "../app/tour/TourWelcome";

export function LibraryPage() {
  const platform = usePlatform();
  const store = useProjectStore();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const folders = useProjectFolders();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [creating, setCreating] = useState<ProjectPreset | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  // File → New project opens the library at "/?new".
  const [params, setParams] = useSearchParams();
  const dialog = creating ?? (params.has("new") ? "deck" : null);
  const closeDialog = () => {
    setCreating(null);
    setParams({}, { replace: true });
  };

  const [recent, setRecent] = useState(() => folders.recent.list());
  const refresh = useCallback(() => {
    void platform.projects.list().then(setProjects);
    setRecent(folders.recent.list());
  }, [platform, folders]);
  // Leaving a project: flush its pending autosave before listing.
  useEffect(() => {
    void store.getState().close().then(refresh);
  }, [store, refresh]);

  const open = async (project: Project) => {
    await platform.projects.save(project);
    navigate(`/p/${project.id}`);
  };
  const create = (name: string, preset: ProjectPreset) => open(createProject(name, preset, locale));
  const openDemo = async () =>
    open(await buildDemoProject(platform, t("library.demoName"), locale));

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

  const showRecent = platform.capabilities.projectsInFolders && recent.length > 0;
  const { openFolder, openLinked, saveToFolder, openRecent, forgetRecent } = useFolderActions(
    refresh,
    setToast,
  );

  const remove = async (p: ProjectSummary) => {
    if (!(await platform.dialogs.confirm(t("library.confirmDelete", { name: p.name })))) return;
    await platform.projects.remove(p.id);
    folders.links.remove(p.id);
    refresh();
  };

  const download = async (p: ProjectSummary) => {
    const project = await platform.projects.load(p.id);
    if (project) await exportProjectFile(platform, project);
  };

  return (
    <div className="page wide">
      <section className="page-head">
        <h1 className="grow">{t("library.title")}</h1>
        {platform.folders && (
          <button type="button" className="btn" onClick={openFolder}>
            <Icon of={FolderOpen} size={14} />
            {t("library.openFolder")}
          </button>
        )}
        <button type="button" className="btn" onClick={importFiles}>
          <Icon of={FileArchive} size={14} />
          {t("library.import")}
        </button>
        <button type="button" className="btn primary" onClick={() => setCreating("deck")}>
          <Icon of={Plus} size={14} />
          {t("library.new")}
        </button>
      </section>

      {showRecent && <RecentFolders entries={recent} onOpen={openRecent} onRemove={forgetRecent} />}

      {projects === null ? (
        <p className="muted">{t("common.loading")}</p>
      ) : projects.length === 0 ? (
        !showRecent && <p className="muted">{t("library.empty")}</p>
      ) : (
        <ul className="pgrid">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              folder={folders.links.get(p.id)?.name}
              onOpenFolder={openLinked}
              onDownload={download}
              onSaveToFolder={platform.folders && saveToFolder}
              onDelete={remove}
            />
          ))}
        </ul>
      )}

      <PresetList onPreset={setCreating} onDemo={openDemo} />
      <LibraryFooter />

      {dialog && (
        <NewProjectDialog
          initialPreset={dialog}
          taken={projects?.map((p) => p.name) ?? []}
          onCreate={create}
          onClose={closeDialog}
        />
      )}
      {toast && <Toast message={toast} onDone={clearToast} />}
      {projects && <TourWelcome hasProjects={projects.length > 0} />}
    </div>
  );
}
