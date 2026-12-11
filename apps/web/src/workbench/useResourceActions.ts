import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  createFolder,
  deleteFolder,
  deleteResource,
  addTokenSet,
  addVariant,
  duplicateResource,
  referenceText,
  moveFolder,
  moveToFolder,
  renameFolder,
  renameResource,
  type Project,
  type ResourceCategory,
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
  const taken = ref.kind === "keyword" && project.keywords.some((k) => k.name === name);
  return taken ? undefined : name;
}

/** Rename, duplicate, delete (with undo) and copy-reference for tree rows. */
export function useResourceActions(project: Project) {
  const store = useProjectStore();
  const { t, locale } = useI18n();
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

  /** Adds a variant of a component and returns its id, so the caller can open it. */
  const addComponentVariant = (baseId: string, baseName: string) => {
    let id: string | undefined;
    update((d) => void (id = addVariant(d, baseId, t("tree.variantName", { name: baseName }))?.id));
    return id;
  };

  /** Adds a token set over a table and returns its deck id, so the caller can open it. */
  const addTokenSetFor = (tableId: string, tableName: string) => {
    let id: string | undefined;
    update(
      (d) =>
        void (id = addTokenSet(
          d,
          tableId,
          t("tree.tokenSetName", { name: tableName }),
          locale,
        )?.id),
    );
    return id;
  };

  const remove = (ref: ResourceRef, label: string) => {
    update((d) => deleteResource(d, ref));
    if (ref.kind === "component" && pathname.endsWith(`/c/${ref.id}`)) {
      void navigate(`/p/${project.id}`);
    }
    notifyRemoved(label);
  };

  const notifyRemoved = (label: string) => {
    const undo = { label: t("editor.undo"), run: () => store.getState().undo() };
    setNotice({ message: t("tree.deleted", { name: label }), action: undo });
  };

  /** Adds a folder named "New folder" and returns its id, for renaming in place. */
  const addFolder = (category: ResourceCategory, parent?: string) => {
    let id = "";
    update((d) => void (id = createFolder(d, category, t("tree.newFolder"), parent).id));
    return id;
  };

  const folders = {
    add: addFolder,
    rename: (id: string, raw: string) => {
      const name = raw.trim();
      if (name) update((d) => renameFolder(d, id, name));
    },
    remove: (id: string, label: string) => {
      update((d) => deleteFolder(d, id));
      notifyRemoved(label);
    },
    /** Puts a resource or folder into a folder, or at the category root. */
    move: (item: { ref?: ResourceRef | undefined; folder?: string | undefined }, into?: string) =>
      update((d) => {
        if (item.folder) moveFolder(d, item.folder, into);
        else if (item.ref) moveToFolder(d, item.ref, into);
      }),
  };

  const copyReference = (ref: ResourceRef) => {
    const text = referenceText(ref);
    void navigator.clipboard?.writeText(text);
    setNotice({ message: t("tree.copied", { text }) });
  };

  return {
    ...{ rename, duplicate, addComponentVariant, addTokenSetFor, remove, folders, copyReference },
    ...{ notice, clearNotice },
  };
}
