import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Keyboard } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { HOTKEY_SCOPES, HOTKEYS, hotkeyAction, type HotkeyId } from "../keymap/catalog";
import { chordLabel, isMacPlatform } from "../keymap/chord";
import { keysOf, useKeymap } from "../keymap/keymapStore";
import { Icon } from "../ui/Icon";
import { HotkeyRow } from "./HotkeyRow";
import { KeymapTools } from "./KeymapTools";
import { matchHotkeys } from "./hotkeySearch";
import { useChordCapture } from "./useChordCapture";

/** Back where the page was opened from, or to the library when it was opened directly. */
function useBack() {
  const navigate = useNavigate();
  return () => {
    const state = window.history.state as { idx?: number } | null;
    if (state?.idx) void navigate(-1);
    else void navigate("/");
  };
}

/** Every shortcut of the app by scope: search, rebind, reset. */
export function HotkeysPage() {
  const { t } = useI18n();
  const back = useBack();
  const mac = isMacPlatform();
  const overrides = useKeymap((s) => s.overrides);
  const [query, setQuery] = useState("");
  const [byKey, setByKey] = useState(false);
  useChordCapture(
    byKey,
    (chord) => {
      setQuery(chordLabel(chord, mac));
      setByKey(false);
    },
    () => setByKey(false),
  );

  const nameOf = (id: HotkeyId) => t(hotkeyAction(id)!.label);
  const found = matchHotkeys(HOTKEYS, query, (a) => ({
    name: nameOf(a.id),
    keys: keysOf(overrides, a.id).map((k) => chordLabel(k, mac)),
  }));
  const groups = HOTKEY_SCOPES.map((scope) => ({
    scope,
    actions: found.filter((a) => a.scope === scope),
  })).filter((g) => g.actions.length);

  return (
    <div className="page keys-page">
      <div className="page-head">
        <div className="keys-title">
          <button type="button" className="btn small" onClick={back}>
            <Icon of={ArrowLeft} size={14} /> {t("common.back")}
          </button>
          <h1>{t("keys.title")}</h1>
          <p className="muted">{t("keys.intro")}</p>
        </div>
        <div className="toolbar">
          <input
            type="search"
            className="keys-search"
            aria-label={t("keys.search")}
            placeholder={t("keys.search")}
            value={byKey ? t("keys.press") : query}
            readOnly={byKey}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="button"
            className="btn small"
            aria-pressed={byKey}
            title={t("keys.searchByKey")}
            onClick={() => setByKey((on) => !on)}
          >
            <Icon of={Keyboard} size={14} /> {t("keys.searchByKey")}
          </button>
          <button
            type="button"
            className="btn small"
            disabled={!Object.keys(overrides).length}
            onClick={() => useKeymap.getState().replaceAll({})}
          >
            {t("keys.resetAll")}
          </button>
        </div>
        <KeymapTools />
      </div>
      {groups.length === 0 && <p className="empty">{t("keys.nothing")}</p>}
      {groups.map(({ scope, actions }) => (
        <section key={scope} className="keys-group" aria-labelledby={`keys-${scope}`}>
          <h2 id={`keys-${scope}`}>{t(`keys.scope.${scope}`)}</h2>
          <ul className="keys-list">
            {actions.map((action) => (
              <HotkeyRow key={action.id} action={action} nameOf={nameOf} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
