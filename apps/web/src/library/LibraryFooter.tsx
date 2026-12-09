import { StorageIndicator } from "../app/StorageIndicator";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";

/** Where projects are kept and which build this is, below the presets. */
export function LibraryFooter() {
  const { t } = useI18n();
  const platform = usePlatform();
  return (
    <footer className="lib-footer muted">
      <StorageIndicator />
      <span title={`${__COMMIT__} · ${platform.kind}`}>
        {t("footer.version")} {__APP_VERSION__}
      </span>
    </footer>
  );
}
