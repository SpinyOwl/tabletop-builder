import { useState } from "react";
import { useStore } from "zustand";
import { X } from "lucide-react";
import { addLocale, removeLocale, setDefaultLocale, setFallbackFont } from "@ttb/core";
import { languageName } from "../i18n/languageName";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { TranslatableOffer } from "./TranslatableOffer";

/** Content languages of the project: add, remove, pick the default, fallback fonts. */
export function LanguagesDialog({ onClose }: { onClose(): void }) {
  const { t, locale: ui } = useI18n();
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const update = store.getState().update;
  const [code, setCode] = useState("");
  const [invalid, setInvalid] = useState(false);

  const add = () => {
    let added = false;
    update((d) => void (added = addLocale(d, code)));
    setInvalid(!added);
    if (added) setCode("");
  };

  return (
    <Dialog title={t("lang.title")} onClose={onClose}>
      <p className="muted">{t("lang.hint")}</p>
      <ul className="lang-list">
        {project.locales.map((l) => (
          <li key={l} className="lang-row">
            <label className="lang-default">
              <input
                type="radio"
                name="default-locale"
                checked={project.defaultLocale === l}
                onChange={() => update((d) => setDefaultLocale(d, l))}
              />
              <strong>{languageName(l, ui)}</strong>
              <span className="muted mono">{l}</span>
            </label>
            <input
              className="lang-font"
              aria-label={t("lang.font", { name: languageName(l, ui) })}
              placeholder={t("lang.fontPlaceholder")}
              value={project.fallbackFonts[l] ?? ""}
              onChange={(e) => update((d) => setFallbackFont(d, l, e.target.value))}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={t("lang.remove", { name: languageName(l, ui) })}
              disabled={l === project.defaultLocale}
              onClick={() => update((d) => removeLocale(d, l))}
            >
              <Icon of={X} />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="lang-add"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          aria-label={t("lang.code")}
          placeholder="de, pt-BR"
          value={code}
          aria-invalid={invalid}
          onChange={(e) => setCode(e.target.value)}
        />
        <button type="submit" className="btn">
          {t("lang.add")}
        </button>
      </form>
      {project.locales.length > 1 && <TranslatableOffer project={project} update={update} />}
      {invalid && (
        <p className="dialog-error" role="alert">
          {t("lang.invalid")}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn primary" onClick={onClose}>
          {t("lang.done")}
        </button>
      </div>
    </Dialog>
  );
}
