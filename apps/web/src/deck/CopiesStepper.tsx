import type { MouseEvent } from "react";
import { Minus, Plus } from "lucide-react";
import type { Row } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import type { RowCopies } from "./useRowCopies";

interface Props {
  row: Row;
  copies: RowCopies;
  /** Name of the card, for the buttons' labels. */
  name: string;
  className?: string;
}

/** − ×N + for the copies of a card's row; clicks don't reach the tile under it. */
export function CopiesStepper({ row, copies, name, className = "" }: Props) {
  const { t } = useI18n();
  const n = copies.of(row);
  const step = (by: number) => (e: MouseEvent) => {
    e.stopPropagation();
    copies.set(row, n + by);
  };
  return (
    <div
      className={`copies-stepper ${className}`}
      role="group"
      aria-label={t("deck.copiesOf", { name })}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("deck.copyLess")}
        title={`${t("deck.copyLess")} (−)`}
        disabled={n === 0}
        onClick={step(-1)}
      >
        <Icon of={Minus} size={12} />
      </button>
      <output aria-live="polite">×{n}</output>
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("deck.copyMore")}
        title={`${t("deck.copyMore")} (+)`}
        onClick={step(1)}
      >
        <Icon of={Plus} size={12} />
      </button>
    </div>
  );
}
