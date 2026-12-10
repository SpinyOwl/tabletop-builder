import { useState, type KeyboardEvent } from "react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useEditorItems } from "./editorCommands";
import { filterItems, type PaletteItem, type PaletteStep } from "./paletteItems";

const LIMIT = 50;

/**
 * Ctrl+K: type to find a resource or a command (the open editor's own first),
 * Enter runs it or shows the list it leads to, Escape closes.
 */
export function CommandPalette({ items, onClose }: { items: PaletteItem[]; onClose(): void }) {
  const { t } = useI18n();
  const [step, setStep] = useState<{ placeholder: string; items: PaletteItem[] }>();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const editorItems = useEditorItems();
  const found = filterItems(step?.items ?? [...editorItems, ...items], query).slice(0, LIMIT);
  const current = Math.min(active, found.length - 1);

  const search = (text: string) => {
    setQuery(text);
    setActive(0);
  };
  const enter = (next: PaletteStep) => {
    setStep({ placeholder: next.placeholder, items: next.items() });
    search("");
  };
  const run = (item: PaletteItem | undefined) => {
    if (!item) return;
    if ("next" in item) return enter(item.next);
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
          placeholder={step?.placeholder ?? t("palette.placeholder")}
          value={query}
          autoFocus
          onChange={(e) => search(e.target.value)}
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
