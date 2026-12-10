import { RotateCcw } from "lucide-react";
import { ADDED, PLACED } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import type { EditTarget } from "./editTarget";

interface Props {
  target: EditTarget;
  nodeIds: string[];
  /** What the edits belong to, e.g. "Edits of this card only". */
  title: string;
  resetLabel: string;
  /** Shown when the selected layers have no edits of their own. */
  inherited: string;
}

/** Inspector header while editing differences: what the selection changes and a way back. */
export function OverrideBar({ target, nodeIds, title, resetLabel, inherited }: Props) {
  const { t } = useI18n();
  if (!target.active) return null;
  const label = (key: string) =>
    key === ADDED ? t("override.added") : key === PLACED ? t("override.moved") : key;
  const changed = nodeIds.flatMap((id) => Object.keys(target.overrides[id] ?? {}).map(label));
  return (
    <div className="card-override" role="status">
      <strong>{title}</strong>
      {changed.length > 0 ? (
        <>
          <span className="muted">{t("override.changed", { list: changed.join(", ") })}</span>
          <button
            type="button"
            className="btn small"
            onClick={() => nodeIds.forEach((id) => target.reset(id))}
          >
            <Icon of={RotateCcw} size={14} />
            {resetLabel}
          </button>
        </>
      ) : (
        <span className="muted">{inherited}</span>
      )}
    </div>
  );
}
