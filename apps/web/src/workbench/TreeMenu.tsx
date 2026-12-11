import { useEffect, useRef, useState } from "react";
import type { ResourceRef, TreeNode } from "@ttb/core";
import { Check } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useHotkeyLabel } from "../keymap/useHotkeyLabel";

type Command = (() => void) | undefined;

/** What a row offers; missing commands are left out of the menu. */
export interface MenuCommands {
  open?: Command;
  newFolder?: Command;
  rename?: Command;
  duplicate?: Command;
  variant?: Command;
  /** Tables: a token set over this table. */
  tokenSet?: Command;
  usages?: (() => ResourceRef[]) | undefined;
  copyReference?: Command;
  remove?: Command;
  /** Components: whether they sit under a row per type; toggles on pick. */
  groupByType?: { on: boolean; toggle(): void } | undefined;
  /** Opens a resource found by "find usages". */
  show?: (ref: ResourceRef) => void;
  labelOf?: (ref: ResourceRef) => string;
}

interface Props {
  node: TreeNode;
  at: { x: number; y: number };
  commands: MenuCommands;
  onClose(): void;
}

/** Context menu of a resource row; "find usages" swaps the items for the list of users. */
export function TreeMenu({ node, at, commands, onClose }: Props) {
  const { t } = useI18n();
  const renameKey = useHotkeyLabel("tree.rename");
  const removeKey = useHotkeyLabel("tree.remove");
  const ref = useRef<HTMLUListElement>(null);
  const [usages, setUsages] = useState<ResourceRef[] | null>(null);

  useEffect(() => {
    ref.current?.querySelector("button")?.focus();
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [onClose, usages]);

  const run = (command: () => void) => () => {
    command();
    onClose();
  };
  const item = (label: string, command: Command, hint?: string, danger = false) =>
    command && (
      <li role="none" key={label}>
        <button
          type="button"
          role="menuitem"
          className={danger ? "menu-item danger" : "menu-item"}
          onClick={run(command)}
        >
          {label}
          {hint && <kbd className="menu-hint">{hint}</kbd>}
        </button>
      </li>
    );

  const items = usages
    ? usages.length === 0
      ? [
          <li key="none" className="menu-note muted">
            {t("tree.unused")}
          </li>,
        ]
      : usages.map((u) => item(commands.labelOf?.(u) ?? u.id, () => commands.show?.(u)))
    : [
        item(t("common.open"), commands.open),
        item(t("tree.newFolder"), commands.newFolder),
        item(t("tree.rename"), commands.rename, renameKey),
        item(t("tree.duplicate"), commands.duplicate),
        item(t("tree.variant"), commands.variant),
        item(t("tree.tokenSet"), commands.tokenSet),
        commands.usages && (
          <li role="none" key="usages">
            <button
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => setUsages(commands.usages?.() ?? [])}
            >
              {t("tree.findUsages")}
            </button>
          </li>
        ),
        item(t("tree.copyReference"), commands.copyReference),
        commands.groupByType && (
          <li role="none" key="groupByType">
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={commands.groupByType.on}
              className="menu-item"
              onClick={run(commands.groupByType.toggle)}
            >
              {t("tree.groupByType")}
              {commands.groupByType.on && (
                <span className="menu-check">
                  <Icon of={Check} size={14} />
                </span>
              )}
            </button>
          </li>
        ),
        commands.remove && <li role="separator" key="sep" className="menu-sep" />,
        item(t("common.delete"), commands.remove, removeKey, true),
      ];

  return (
    <ul
      ref={ref}
      role="menu"
      aria-label={usages ? t("tree.usedBy", { name: node.label }) : node.label}
      className="menu tree-menu"
      style={{ left: at.x, top: at.y }}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      {usages && <li className="menu-note label">{t("tree.usedBy", { name: node.label })}</li>}
      {items}
    </ul>
  );
}
