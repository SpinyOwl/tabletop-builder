import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  deleteResource,
  duplicateResource,
  referenceText,
  renameResource,
  type Project,
  type ResourceRef,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { cleanIconCode } from "../resources/iconCodes";
import { isNewVariableName } from "../resources/variableValue";
import { useProjectStore } from "../state/context";

export interface Notice {
  message: string;
  action?: { label: string; run(): void } | undefined;
}

/** The new name, cleaned, or undefined when it is empty or already taken. */
export function acceptedName(project: Project, ref: ResourceRef, raw: string): string | undefined {
  const name = ref.kind === "icon" ? cleanIconCode(raw) : raw.trim();
  if (!name) return undefined;
  if (ref.kind === "variable") return isNewVariableName(project, name) ? name : undefined;
  if (ref.kind === "icon") return project.icons.some((i) => i.code === name) ? undefined : name;
  if (ref.kind === "keyword") {
    return project.keywords.some((k) => k.name === name) ? undefined : name;
  }
  return name;
}

/** Rename, duplicate, delete (with undo) and copy-reference for tree rows. */
export function useResourceActions(project: Project) {
  const store = useProjectStore();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [notice, setNotice] = useState<Notice | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);
  const update = (recipe: (draft: Project) => void) => store.getState().update(recipe);

  const rename = (ref: ResourceRef, raw: string) => {
    const name = acceptedName(project, ref, raw);
    if (name) update((d) => renameResource(d, ref, name));
  };

  const duplicate = (ref: ResourceRef) => update((d) => void duplicateResource(d, ref));

  const remove = (ref: ResourceRef, label: string) => {
    update((d) => deleteResource(d, ref));
    if (ref.kind === "component" && pathname.endsWith(`/c/${ref.id}`)) {
      void navigate(`/p/${project.id}`);
    }
    const undo = { label: t("editor.undo"), run: () => store.getState().undo() };
    setNotice({ message: t("tree.deleted", { name: label }), action: undo });
  };

  const copyReference = (ref: ResourceRef) => {
    const text = referenceText(ref);
    void navigator.clipboard?.writeText(text);
    setNotice({ message: t("tree.copied", { text }) });
  };

  return { rename, duplicate, remove, copyReference, notice, clearNotice };
}
