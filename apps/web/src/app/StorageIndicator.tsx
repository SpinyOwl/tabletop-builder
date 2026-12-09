import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import type { StorageUsage } from "@ttb/platform";
import { usePlatform } from "../platform/context";
import { useI18n } from "../i18n/useI18n";
import { formatBytes } from "../ui/format";
import { Icon } from "../ui/Icon";

export function StorageIndicator() {
  const platform = usePlatform();
  const { t, locale } = useI18n();
  const [usage, setUsage] = useState<StorageUsage>();
  const [persisted, setPersisted] = useState(true);

  useEffect(() => {
    void platform.storage.estimate().then(setUsage);
    void platform.storage.persisted().then(setPersisted);
  }, [platform]);

  return (
    <span className="storage">
      {usage && usage.quota > 0 && (
        <span>
          {t("storage.usage", {
            usage: formatBytes(usage.usage, locale),
            quota: formatBytes(usage.quota, locale),
          })}
        </span>
      )}
      {persisted ? (
        usage && (
          <span title={t("storage.persisted")} aria-label={t("storage.persisted")}>
            <Icon of={Lock} size={12} />
          </span>
        )
      ) : (
        <button
          type="button"
          className="linklike"
          onClick={() => void platform.storage.persist().then(setPersisted)}
        >
          {t("storage.persist")}
        </button>
      )}
    </span>
  );
}
