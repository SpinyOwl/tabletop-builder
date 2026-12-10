import { useEffect, useState } from "react";
import type { FolderRef, OpenRequest } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectFolders } from "../state/folderLinks";
import type { LoadedFolder } from "../state/folderSync";
import { readProjectFile, unpackInto, type ProjectFolderFiles } from "../state/unpackTtb";
import { Dialog } from "../ui/Dialog";

type ProjectFileRequest = Extract<OpenRequest, { kind: "projectFile" }>;

interface Props {
  request: ProjectFileRequest;
  onOpened(loaded: LoadedFolder): void;
  onClose(): void;
}

/** The .ttb read and checked, or why it could not be. */
function useCheckedFile(data: Uint8Array) {
  const [result, setResult] = useState<ProjectFolderFiles | Error | null>(null);
  useEffect(() => {
    let live = true;
    readProjectFile(data).then(
      (r) => live && setResult(r),
      (e: Error) => live && setResult(e),
    );
    return () => {
      live = false;
    };
  }, [data]);
  return result;
}

/** Offers to unpack a .ttb the OS handed over into a folder next to it, then opens the folder. */
export function UnpackDialog({ request, onOpened, onClose }: Props) {
  const { t } = useI18n();
  const platform = usePlatform();
  const folders = useProjectFolders();
  const checked = useCheckedFile(request.data);
  const [target, setTarget] = useState<FolderRef>(request.beside);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    const picked = await platform.folders?.pick();
    if (picked) setTarget(picked);
    setError(null);
  };

  const unpack = async () => {
    if (!checked || checked instanceof Error) return;
    try {
      const loaded = await unpackInto(platform, folders, target, checked);
      if (loaded) onOpened(loaded);
      else setError(t("unpack.notEmpty"));
    } catch (e) {
      setError(t("unpack.failed", { name: request.name, error: (e as Error).message }));
    }
  };

  const status =
    checked === null
      ? t("unpack.checking")
      : checked instanceof Error
        ? t("unpack.failed", { name: request.name, error: checked.message })
        : t(checked.missing ? "unpack.checkedMissing" : "unpack.checked", {
            name: checked.project.name,
            count: checked.files.size,
            missing: checked.missing,
          });

  return (
    <Dialog title={t("unpack.title", { name: request.name })} onClose={onClose}>
      <div className="form">
        <p>{t("unpack.intro")}</p>
        <div className="field">
          <span>{t("unpack.folder")}</span>
          <div className="path-field">
            <input readOnly value={target.id} aria-label={t("unpack.folder")} />
            <button type="button" className="btn" onClick={choose}>
              {t("unpack.choose")}
            </button>
          </div>
        </div>
        <p className="muted" role="status">
          {status}
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!checked || checked instanceof Error}
            onClick={unpack}
          >
            {t("unpack.submit")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
