import { useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "../i18n/useI18n";
import { useActiveHotkeys } from "../keymap/activeHotkeys";
import { HOTKEY_SCOPES, HOTKEYS } from "../keymap/catalog";
import { chordLabel, isMacPlatform } from "../keymap/chord";
import { keysOf, useKeymap } from "../keymap/keymapStore";
import { useHotkeys } from "../keymap/useHotkeys";
import { Dialog } from "../ui/Dialog";

/** «?» shows the keys the current screen answers to, with a way to the hotkeys page. */
export function CheatSheet() {
  const [open, setOpen] = useState(false);
  useHotkeys({ "app.cheatSheet": () => setOpen((was) => !was) });
  return open ? <CheatSheetDialog onClose={() => setOpen(false)} /> : null;
}

function CheatSheetDialog({ onClose }: { onClose(): void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const mac = isMacPlatform();
  const active = useActiveHotkeys((s) => s.counts);
  const overrides = useKeymap((s) => s.overrides);
  const shown = HOTKEYS.filter((a) => a.id in active && keysOf(overrides, a.id).length);
  const groups = HOTKEY_SCOPES.map((scope) => ({
    scope,
    actions: shown.filter((a) => a.scope === scope),
  })).filter((g) => g.actions.length);

  return (
    <Dialog title={t("keys.cheatSheet")} onClose={onClose}>
      <div className="keys-sheet">
        {groups.map(({ scope, actions }) => (
          <section key={scope} aria-label={t(`keys.scope.${scope}`)}>
            <h3>{t(`keys.scope.${scope}`)}</h3>
            <dl>
              {actions.map((a) => (
                <div key={a.id}>
                  <dt>{t(a.label)}</dt>
                  <dd>
                    {keysOf(overrides, a.id).map((k) => (
                      <kbd key={k}>{chordLabel(k, mac)}</kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            onClose();
            void navigate("/keys");
          }}
        >
          {t("keys.allKeys")}
        </button>
      </div>
    </Dialog>
  );
}
