import { useState } from "react";
import { Info } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { splitHint } from "./format";
import { Icon } from "./Icon";

/**
 * A muted explanation under a setting, set smaller than the fields. A long
 * one shows its first sentence; ⓘ unfolds the rest.
 */
export function Hint({ text, className }: { text: string; className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [lead, rest] = splitHint(text);
  return (
    <p className={className ? `hint ${className}` : "hint"}>
      {lead}
      {rest && open && ` ${rest}`}
      {rest && (
        <button
          type="button"
          className="hint-more"
          aria-expanded={open}
          aria-label={t(open ? "common.less" : "common.more")}
          title={t(open ? "common.less" : "common.more")}
          onClick={() => setOpen(!open)}
        >
          <Icon of={Info} size={12} />
        </button>
      )}
    </p>
  );
}
