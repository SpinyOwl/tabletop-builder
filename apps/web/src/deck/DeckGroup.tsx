import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

interface Props {
  /** Header text; empty for cards whose grouping cell is empty. */
  label: string;
  count: number;
  children: ReactNode;
}

/** A titled run of cards sharing one value; the title sticks and folds the run. */
export function DeckGroup({ label, count, children }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(true);
  return (
    <section className="deck-group">
      <button
        type="button"
        className="deck-group-head"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon of={open ? ChevronDown : ChevronRight} size={14} />
        <span className="deck-group-label">{label || t("deck.noValue")}</span>
        <span className="muted deck-group-count">{t("deck.groupCount", { count })}</span>
      </button>
      {open && children}
    </section>
  );
}
