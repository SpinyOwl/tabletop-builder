import type { KeyboardEvent } from "react";
import { ExternalLink } from "lucide-react";
import type { ProjectText } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

interface Props {
  text: ProjectText;
  source: string;
  target: string;
  onOpen(text: ProjectText): void;
  onWrite(text: ProjectText, value: string): void;
}

/** One text: where it lives, its source-language text and the editable translation. */
export function TranslationRow({ text, source, target, onOpen, onWrite }: Props) {
  const { t } = useI18n();
  const value = text.values[target] ?? "";
  const commit = (next: string) => next !== value && onWrite(text, next);
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
    if (e.key === "Escape") {
      e.currentTarget.value = value;
      e.currentTarget.blur();
    }
  };
  return (
    <li className="tr-row">
      <button
        type="button"
        className="tr-place"
        title={t("translations.open")}
        onClick={() => onOpen(text)}
      >
        <span className="tr-label">{text.label}</span>
        <Icon of={ExternalLink} size={12} />
      </button>
      <p className="tr-source" lang={source} title={text.values[source]}>
        {text.values[source]}
      </p>
      <textarea
        key={`${target}:${value}`}
        className={value ? "tr-target" : "tr-target missing"}
        lang={target}
        aria-label={`${text.label} (${target.toUpperCase()})`}
        rows={2}
        defaultValue={value}
        onBlur={(e) => commit(e.currentTarget.value)}
        onKeyDown={onKeyDown}
      />
    </li>
  );
}
