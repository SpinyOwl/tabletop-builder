import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { moveFocus } from "../ui/menuFocus";
import { matchingOptions, SEARCH_FROM, type LocaleOption } from "./localeOptions";

interface Props {
  options: LocaleOption[];
  value: string;
  onPick(code: string): void;
  onManage(): void;
  /** Viewport point under the picker button: the tool bar scrolls, so the menu is fixed. */
  at: { left: number; top: number };
}

function OptionRow({
  option,
  chosen,
  onPick,
}: {
  option: LocaleOption;
  chosen: boolean;
  onPick(): void;
}) {
  const { t } = useI18n();
  const { code, name, percent, progress } = option;
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={chosen}
      className="menu-item locale-option"
      onClick={onPick}
    >
      <span className="locale-code">{code.toUpperCase()}</span>
      <span className="locale-name">{name}</span>
      <span
        className={
          percent !== undefined && percent < 100 ? "locale-progress partial" : "locale-progress"
        }
        title={progress && t("lang.progress", { done: progress.done, total: progress.total })}
      >
        {percent === undefined ? t("lang.default") : `${percent} %`}
      </span>
      <span className="locale-tick">{chosen && <Icon of={Check} size={14} />}</span>
    </button>
  );
}

/** The picker's drop-down: search (for long lists), the languages, «Languages…». */
export function LocaleMenu({ options, value, onPick, onManage, at }: Props) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const searchable = options.length >= SEARCH_FROM;
  const shown = matchingOptions(options, query);
  useEffect(() => {
    const first = searchable ? "input" : '[aria-checked="true"]';
    root.current?.querySelector<HTMLElement>(first)?.focus();
  }, [searchable]);
  return (
    <div
      ref={root}
      className="menu locale-menu"
      style={at}
      role="menu"
      aria-label={t("lang.preview")}
      onKeyDown={moveFocus}
    >
      {searchable && (
        <input
          type="search"
          className="locale-search"
          placeholder={t("lang.search")}
          aria-label={t("lang.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && shown[0] && onPick(shown[0].code)}
        />
      )}
      <div className="locale-list">
        {shown.map((o) => (
          <OptionRow
            key={o.code}
            option={o}
            chosen={o.code === value}
            onPick={() => onPick(o.code)}
          />
        ))}
        {shown.length === 0 && <p className="muted locale-none">{t("lang.none")}</p>}
      </div>
      <div className="menu-sep" role="separator" />
      <button type="button" role="menuitem" className="menu-item" onClick={onManage}>
        {t("tree.languages")}
      </button>
    </div>
  );
}
