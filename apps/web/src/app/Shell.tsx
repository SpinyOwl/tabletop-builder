import { useState } from "react";
import { Link, Outlet } from "react-router";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { LanguageMenu, ThemeMenu } from "./SettingsMenus";
import { StorageIndicator } from "./StorageIndicator";
import { TitleSlotContext } from "./titleSlot";

export function Shell() {
  const { t } = useI18n();
  const platform = usePlatform();
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  return (
    <div className="shell">
      <header className="titlebar">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={20} height={20} />
          <span>{t("app.title")}</span>
        </Link>
        <div className="titlebar-slot" ref={setSlot} />
        <div className="switches">
          <LanguageMenu />
          <ThemeMenu />
        </div>
      </header>
      <main className="main">
        <TitleSlotContext value={slot}>
          <Outlet />
        </TitleSlotContext>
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
