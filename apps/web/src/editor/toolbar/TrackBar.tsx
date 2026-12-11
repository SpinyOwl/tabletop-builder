import { type Component, type Project, type TrackNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useEditor } from "../editorStore";
import { nodeSetter, type Setter } from "../inspector/types";
import { TRACK_PATHS, countFixed, setTrackPath, shownCount } from "../track/trackPath";
import { Stepper } from "./Stepper";

interface Props {
  component: Component;
  update(recipe: (draft: Project) => void): void;
}

/** Path choice as a segmented control. */
function PathSwitch({ node, set }: { node: TrackNode; set: Setter }) {
  const { t } = useI18n();
  return (
    <span className="seg" role="group" aria-label={t("track.path")}>
      {TRACK_PATHS.map((path) => (
        <button
          key={path}
          type="button"
          aria-pressed={node.path === path}
          onClick={() => setTrackPath(node, set, path)}
        >
          {t(`track.${path}`)}
        </button>
      ))}
    </span>
  );
}

/** Track bar: the path, the number of spaces and the highlight step of the selected track. */
export function TrackBar({ node, component, update }: Props & { node: TrackNode }) {
  const { t } = useI18n();
  const side = useEditor((s) => s.side);
  const set = nodeSetter(update, component.id, side, [node.id]);
  return (
    <>
      <span className="cb-text">{node.name ?? t("node.track")}</span>
      <span className="cb-sep" />
      <PathSwitch node={node} set={set} />
      <Stepper
        label={t("track.count")}
        value={shownCount(node)}
        min={1}
        disabled={countFixed(node)}
        onChange={(v) => set("count", v)}
      />
      <Stepper
        label={t("track.highlightEvery")}
        value={node.highlightEvery}
        onChange={(v) => set("highlightEvery", v)}
      />
      <span className="cb-sep" />
      <span className="cb-text">{t("toolbar.spaceLabelHint")}</span>
    </>
  );
}
