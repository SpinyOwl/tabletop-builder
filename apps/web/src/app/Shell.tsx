import { Link, Outlet } from "react-router";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { LanguageMenu, ThemeMenu } from "./SettingsMenus";
import { StorageIndicator } from "./StorageIndicator";

export function Shell() {
  const { t } = useI18n();
  const platform = usePlatform();

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={24} height={24} />
          <span>{t("app.title")}</span>
        </Link>
        <div className="switches">
          <LanguageMenu />
          <ThemeMenu />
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
      <Link to="/">{t("app.title")}</Link>
    </div>
  );
}

/** Start page until the project library arrives. */
export function Home() {
  const { t } = useI18n();
  return (
    <div className="page">
      <h1>{t("app.title")}</h1>
      <p className="muted">{t("app.tagline")}</p>
    </div>
  );
}
