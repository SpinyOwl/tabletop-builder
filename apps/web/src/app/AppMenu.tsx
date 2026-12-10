import { Fragment, useId, useRef, useState, type KeyboardEvent } from "react";
import { Menu } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { menuCommands, MENUS, shortcutLabel, useCommands, type AppCommand } from "./commands";

const STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** Moves focus between the enabled menu items with the arrow keys, wrapping around. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  const step = STEP[e.key];
  if (!step) return;
  e.preventDefault();
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]:enabled")];
  const at = items.indexOf(document.activeElement as HTMLElement);
  items[(at + step + items.length) % items.length]?.focus();
}

/** The web app's ☰ button: the same File/Edit/View/Help commands the desktop menu bar has. */
export function AppMenu() {
  const { t } = useI18n();
  const sources = useCommands((s) => s.sources);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const close = () => setOpen(false);
  useDismiss(root, open, close);

  const commands = menuCommands(sources);
  const run = (command: AppCommand) => {
    close();
    void command.run();
  };

  return (
    <div className="menu-root app-menu-root" ref={root}>
      <button
        type="button"
        className="icon-btn"
        aria-label={t("menu.label")}
        title={t("menu.label")}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon of={Menu} />
      </button>
      {open && (
        <div
          id={menuId}
          className="menu app-menu"
          role="menu"
          aria-label={t("menu.label")}
          onKeyDown={moveFocus}
        >
          {MENUS.map((menu) => {
            const items = commands.filter((c) => c.menu === menu);
            if (!items.length) return null;
            return (
              <div key={menu} role="group" aria-label={t(`menu.${menu}`)}>
                <div className="menu-heading">{t(`menu.${menu}`)}</div>
                {items.map((c, i) => (
                  <Fragment key={c.id}>
                    {c.submenu && c.submenu !== items[i - 1]?.submenu && (
                      <div className="menu-heading sub">{c.submenu}</div>
                    )}
                    {c.separated && <div className="menu-sep" role="separator" />}
                    <button
                      type="button"
                      role="menuitem"
                      className={c.submenu ? "menu-item sub" : "menu-item"}
                      disabled={c.disabled}
                      onClick={() => run(c)}
                    >
                      <span className="grow">{c.label}</span>
                      {c.shortcut && <span className="menu-hint">{shortcutLabel(c.shortcut)}</span>}
                    </button>
                  </Fragment>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
