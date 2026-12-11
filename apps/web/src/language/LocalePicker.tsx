import { useRef, useState } from "react";
import { useStore } from "zustand";
import { ChevronDown, Globe } from "lucide-react";
import { languageName } from "../i18n/languageName";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { LanguagesDialog } from "../workbench/LanguagesDialog";
import { LocaleMenu } from "./LocaleMenu";
import { localeOptions } from "./localeOptions";

interface Props {
  locales: readonly string[];
  value: string;
  onChange(code: string): void;
}

/** «🌐 DE ▾»: the content language for projects with many languages. */
export function LocalePicker({ locales, value, onChange }: Props) {
  const { t, locale: ui } = useI18n();
  const project = useStore(useProjectStore(), (s) => s.project);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [managing, setManaging] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = () => setAnchor(null);
  useDismiss(root, anchor !== null, close);
  const name = languageName(value, ui);
  return (
    <div className="menu-root locale-picker" ref={root}>
      <button
        type="button"
        className="btn small"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-label={`${t("lang.preview")}: ${name}`}
        title={name}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget.getBoundingClientRect())}
      >
        <Icon of={Globe} size={14} />
        {value.toUpperCase()}
        <Icon of={ChevronDown} size={12} />
      </button>
      {anchor && (
        <LocaleMenu
          options={localeOptions(locales, project, ui)}
          value={value}
          at={{ left: anchor.left, top: anchor.bottom + 4 }}
          onPick={(code) => {
            onChange(code);
            close();
          }}
          onManage={() => {
            close();
            setManaging(true);
          }}
        />
      )}
      {managing && <LanguagesDialog onClose={() => setManaging(false)} />}
    </div>
  );
}
