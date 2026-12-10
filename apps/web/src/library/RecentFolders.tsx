import { useEffect, useState } from "react";
import { Folder, FolderX, X } from "lucide-react";
import { usePlatform } from "../platform/context";
import { useI18n } from "../i18n/useI18n";
import type { RecentFolder } from "../state/recentFolders";
import { formatDate } from "../ui/format";
import { Icon } from "../ui/Icon";

interface Props {
  entries: RecentFolder[];
  onOpen(entry: RecentFolder): void;
  onRemove(entry: RecentFolder): void;
}

/** Ids of the listed folders that are gone from disk. */
function useMissingFolders(entries: RecentFolder[]): ReadonlySet<string> {
  const platform = usePlatform();
  const [missing, setMissing] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    let live = true;
    const access = platform.folders;
    if (!access) return;
    void Promise.all(entries.map((e) => access.ensureAccess(e.folder))).then((found) => {
      if (live) setMissing(new Set(entries.filter((_, i) => !found[i]).map((e) => e.folder.id)));
    });
    return () => {
      live = false;
    };
  }, [platform, entries]);
  return missing;
}

/** Project folders opened lately: name, path, when, and a mark on folders gone from disk. */
export function RecentFolders({ entries, onOpen, onRemove }: Props) {
  const { t, locale } = useI18n();
  const missing = useMissingFolders(entries);
  if (!entries.length) return null;
  return (
    <section className="recent-section">
      <h2 className="presets-title">{t("library.recentFolders")}</h2>
      <ul className="recent">
        {entries.map((entry) => {
          const gone = missing.has(entry.folder.id);
          return (
            <li key={entry.folder.id} className="recent-row" data-missing={gone || undefined}>
              <button type="button" className="recent-open" onClick={() => onOpen(entry)}>
                <Icon of={gone ? FolderX : Folder} size={16} />
                <span className="recent-name">
                  <strong>{entry.name}</strong>
                  <small className="muted">{entry.folder.id}</small>
                </span>
                {gone && <span className="recent-gone">{t("library.folderMissing")}</span>}
                <span className="muted recent-when">{formatDate(entry.openedAt, locale)}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                title={t("library.removeRecent", { name: entry.name })}
                aria-label={t("library.removeRecent", { name: entry.name })}
                onClick={() => onRemove(entry)}
              >
                <Icon of={X} size={14} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
