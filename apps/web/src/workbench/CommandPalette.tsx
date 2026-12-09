import { useState, type KeyboardEvent } from "react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { filterItems, type PaletteItem } from "./paletteItems";

const LIMIT = 50;

/** Ctrl+K: type to find a resource or a command, Enter runs it, Escape closes. */
export function CommandPalette({ items, onClose }: { items: PaletteItem[]; onClose(): void }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const found = filterItems(items, query).slice(0, LIMIT);
  const current = Math.min(active, found.length - 1);

  const run = (item: PaletteItem | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "Enter") run(found[current]);
    else if (e.key === "ArrowDown") setActive((current + 1) % Math.max(found.length, 1));
    else if (e.key === "ArrowUp")
      setActive((current - 1 + found.length) % Math.max(found.length, 1));
    else return;
    e.preventDefault();
  };

  return (
    <div
      className="backdrop palette-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label={t("palette.title")}>
        <input
          className="palette-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={found[current] && `palette-${current}`}
          aria-label={t("palette.title")}
          placeholder={t("palette.placeholder")}
          value={query}
          autoFocus
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
        />
        <ul id="palette-list" role="listbox" className="palette-list">
          {found.flatMap((item, i) => [
            ...(item.group !== found[i - 1]?.group
              ? [
                  <li key={item.group} role="presentation" className="palette-group">
                    {t(`palette.${item.group}`)}
                  </li>,
                ]
              : []),
            <li
              key={item.key}
              id={`palette-${i}`}
              role="option"
              aria-selected={i === current}
              className="palette-item"
              onMouseEnter={() => setActive(i)}
              onClick={() => run(item)}
            >
              <Icon of={item.icon} size={14} />
              <span className="palette-label">{item.label}</span>
              {item.hint && <span className="palette-hint">{item.hint}</span>}
            </li>,
          ])}
          {found.length === 0 && <li className="palette-empty muted">{t("palette.nothing")}</li>}
        </ul>
      </div>
    </div>
  );
}
