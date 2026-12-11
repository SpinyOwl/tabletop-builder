import { useState } from "react";
import { Link, Outlet } from "react-router";
import { useI18n } from "../i18n/useI18n";
import { CheatSheet } from "../keys/CheatSheet";
import { usePlatform } from "../platform/context";
import { AppCommands } from "./AppCommands";
import { AppMenu } from "./AppMenu";
import { NativeWindow } from "./NativeWindow";
import { OpenRequestHandler } from "./OpenRequestHandler";
import { LanguageMenu, ThemeMenu } from "./SettingsMenus";
import { TitleSlotContext } from "./titleSlot";
import { TourCommands } from "./tour/TourCommands";
import { TourOverlay } from "./tour/TourOverlay";

export function Shell() {
  const { t } = useI18n();
  const platform = usePlatform();
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  return (
    <div className="shell">
      <header className="titlebar">
        {!platform.window && <AppMenu />}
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
      <OpenRequestHandler />
      <AppCommands />
      <CheatSheet />
      <TourOverlay />
      <TourCommands />
      {platform.window && <NativeWindow window={platform.window} />}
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
