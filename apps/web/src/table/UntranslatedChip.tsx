import { TriangleAlert } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

interface Props {
  count: number;
  /** Shows only the rows that miss a translation. */
  active: boolean;
  onToggle(): void;
}

/** "N untranslated": a warning that also filters the grid to those rows. */
export function UntranslatedChip({ count, active, onToggle }: Props) {
  const { t } = useI18n();
  if (count === 0 && !active) return null;
  return (
    <button
      type="button"
      className="btn small tg-untranslated"
      aria-pressed={active}
      title={t("table.onlyUntranslated")}
      onClick={onToggle}
    >
      <Icon of={TriangleAlert} size={14} />
      {t("table.untranslated", { count })}
    </button>
  );
}
