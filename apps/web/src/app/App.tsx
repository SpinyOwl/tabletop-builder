import { CARD_SIZES } from "@ttb/core";
import { detectRuntime } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { LOCALES } from "../i18n/messages";
import { Segmented } from "./Segmented";
import { THEME_MODES, useTheme } from "./theme";

export function App() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <img src="/favicon.svg" alt="" width={24} height={24} />
          <span>{t("app.title")}</span>
        </div>
        <div className="switches">
          <Segmented
            label={t("lang.label")}
            value={locale}
            options={LOCALES.map((l) => ({ value: l, label: l.toUpperCase() }))}
            onChange={setLocale}
          />
          <Segmented
            label={t("theme.label")}
            value={theme}
            options={THEME_MODES.map((m) => ({ value: m, label: t(`theme.${m}`) }))}
            onChange={setTheme}
          />
        </div>
      </header>

      <main className="page">
        <section className="hero">
          <h1>{t("library.title")}</h1>
          <p className="muted">{t("app.tagline")}</p>
        </section>

        <section className="empty">
          <p>{t("library.empty")}</p>
        </section>

        <section>
          <h2 className="label">{t("library.presets")}</h2>
          <ul className="presets">
            {CARD_SIZES.map((s) => (
              <li key={s.id}>
                <div
                  className="preset-card"
                  style={{ aspectRatio: `${s.width} / ${s.height}` }}
                  aria-hidden
                />
                <strong>{s.label}</strong>
                <span className="mono muted">
                  {s.width} × {s.height} mm
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer mono muted">
        {t("footer.version")} {__APP_VERSION__} · {__COMMIT__} · {detectRuntime()}
      </footer>
    </div>
  );
}
