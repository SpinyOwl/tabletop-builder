import type { Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Toast } from "../ui/Toast";
import { ConflictDialog } from "./ConflictDialog";
import { useFolderWatch } from "./useFolderWatch";

/** Notices and the conflict dialog of folder watching (desktop). */
export function FolderWatch({ project }: { project: Project }) {
  const { t } = useI18n();
  const { reloaded, clearReloaded, conflict, clearConflict } = useFolderWatch(project);
  return (
    <>
      {reloaded && (
        <Toast
          message={t("watch.reloaded", { files: reloaded.join(", ") })}
          onDone={clearReloaded}
        />
      )}
      {conflict && (
        <ConflictDialog
          paths={conflict.paths}
          // Only a choice closes it: writes to the folder wait for one.
          onClose={() => undefined}
          onChoose={(choice) => {
            clearConflict();
            void conflict.resolve(choice);
          }}
        />
      )}
    </>
  );
}
