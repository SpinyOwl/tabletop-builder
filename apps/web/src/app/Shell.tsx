import { Link, Outlet } from "react-router";
import { useI18n } from "../i18n/useI18n";
import { LOCALES } from "../i18n/messages";
import { usePlatform } from "../platform/context";
import { Segmented } from "./Segmented";
import { StorageIndicator } from "./StorageIndicator";
import { THEME_MODES, useTheme } from "./theme";

export function Shell() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();
  const platform = usePlatform();

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={24} height={24} />
          <span>{t("app.title")}</span>
        </Link>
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
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer mono muted">
        <span>
          {t("footer.version")} {__APP_VERSION__} · {__COMMIT__} · {platform.kind}
        </span>
        <StorageIndicator />
      </footer>
    </div>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="page">
      <h1>{t("notFound.title")}</h1>
      <Link to="/">{t("project.toLibrary")}</Link>
    </div>
  );
}
