import { BUILTIN_ICONS, type Icon, type Project } from "@ttb/core";
import { ImageUp, Upload, X } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { pickImages } from "../editor/images";
import { useAssetHrefs } from "../editor/useAssetHrefs";
import { Icon as UiIcon } from "../ui/Icon";
import { ResourceEmpty, ResourceTabLayout } from "./ResourceTabLayout";
import { cleanIconCode, iconCodeFor } from "./iconCodes";

const PREVIEW = 32;

/** Images placed in text as :code:, plus the built-in vector set. */
export function IconsSection({ project }: { project: Project }) {
  const store = useProjectStore();
  const platform = usePlatform();
  const { t } = useI18n();
  const upload = async () => {
    const assets = await pickImages(platform, true);
    store.getState().update((d) => {
      for (const a of assets) {
        if (!d.assets.some((x) => x.id === a.id)) d.assets.push(a);
        d.icons.push({ code: iconCodeFor(a.name, d.icons), asset: a.id });
      }
    });
  };
  return (
    <ResourceTabLayout
      title={t("res.icons")}
      hint={t("res.iconsHint")}
      count={project.icons.length}
      tools={
        <button type="button" className="btn small" onClick={upload}>
          <UiIcon of={Upload} size={14} />
          {t("res.uploadIcons")}
        </button>
      }
    >
      {project.icons.length === 0 && <ResourceEmpty icon={ImageUp} text={t("res.noIcons")} />}
      <ul className="icon-grid">
        {project.icons.map((icon, i) => (
          <ProjectIcon key={icon.code} project={project} icon={icon} index={i} />
        ))}
      </ul>
      <h2 className="label">{t("res.builtinIcons")}</h2>
      <ul className="icon-grid">
        {BUILTIN_ICONS.map((icon) => (
          <li key={icon.code} title={icon.label}>
            <svg viewBox="0 0 24 24" width={PREVIEW} height={PREVIEW} aria-hidden>
              <path d={icon.d} fill="currentColor" />
            </svg>
            <code>:{icon.code}:</code>
          </li>
        ))}
      </ul>
    </ResourceTabLayout>
  );
}

function ProjectIcon({ project, icon, index }: { project: Project; icon: Icon; index: number }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const href = useAssetHrefs(project)(icon.asset);
  const rename = (raw: string) => {
    const code = cleanIconCode(raw);
    const taken = project.icons.some((x, i) => i !== index && x.code === code);
    if (code && !taken) store.getState().update((d) => void (d.icons[index]!.code = code));
  };
  const remove = () => store.getState().update((d) => void d.icons.splice(index, 1));
  return (
    <li>
      {href ? (
        <img src={href} alt="" width={PREVIEW} height={PREVIEW} />
      ) : (
        <span className="icon-missing" />
      )}
      <input
        aria-label={t("res.code")}
        value={icon.code}
        onChange={(e) => rename(e.target.value)}
      />
      <button
        type="button"
        className="icon-btn"
        title={t("common.delete")}
        aria-label={t("common.delete")}
        onClick={remove}
      >
        <UiIcon of={X} size={12} />
      </button>
    </li>
  );
}
