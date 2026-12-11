import type { TrackNode } from "@ttb/core";
import { trackSpaces } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { CheckField, ColorField, NumberField, Section, SelectField, TextField } from "../fields";
import { defaultTrackPath } from "../track/trackPath";
import type { Setter } from "./types";

const PATHS = ["edge", "snake", "custom"] as const;
const SHAPES = ["square", "circle", "hex"] as const;

const whole = (v: number, min: number) => Math.max(min, Math.round(v));

function PathFields({ node: n, set }: { node: TrackNode; set: Setter }) {
  const { t } = useI18n();
  const setPath = (path: TrackNode["path"]) => {
    set("path", path);
    if (path === "custom" && !n.d) set("d", defaultTrackPath(n));
  };
  return (
    <>
      <SelectField
        label={t("track.path")}
        value={n.path}
        options={PATHS.map((v) => ({ value: v, label: t(`track.${v}`) }))}
        onChange={setPath}
      />
      {n.path === "custom" && (
        <TextField label={t("track.d")} value={n.d} multiline onChange={(v) => set("d", v)} />
      )}
    </>
  );
}

function NumberingFields({ node: n, set }: { node: TrackNode; set: Setter }) {
  const { t } = useI18n();
  return (
    <>
      <div className="f-pair">
        <NumberField label={t("track.start")} value={n.start} onChange={(v) => set("start", v)} />
        <NumberField label={t("track.step")} value={n.step} onChange={(v) => set("step", v)} />
      </div>
      <NumberField
        label={t("track.highlightEvery")}
        step={1}
        min={0}
        value={n.highlightEvery}
        onChange={(v) => set("highlightEvery", whole(v, 0))}
      />
      <CheckField
        label={t("track.rotateLabels")}
        checked={n.rotateLabels}
        onChange={(v) => set("rotateLabels", v)}
      />
    </>
  );
}

/** Path, spaces and numbering of a track node. */
export function TrackSection({ node: n, set }: { node: TrackNode; set: Setter }) {
  const { t } = useI18n();
  const edge = n.path === "edge";
  return (
    <Section title={t("node.track")}>
      <PathFields node={n} set={set} />
      <div className="f-pair">
        <NumberField
          label={t("track.count")}
          step={1}
          min={1}
          value={edge ? trackSpaces(n).length : n.count}
          onChange={(v) => !edge && set("count", whole(v, 1))}
        />
        <NumberField
          label={t("track.size")}
          unit="mm"
          min={1}
          value={n.size}
          onChange={(v) => v > 0 && set("size", v)}
        />
      </div>
      <SelectField
        label={t("track.shape")}
        value={n.shape}
        options={SHAPES.map((v) => ({ value: v, label: t(`track.${v}`) }))}
        onChange={(v) => set("shape", v)}
      />
      <NumberingFields node={n} set={set} />
      <div className="f-pair">
        <ColorField label={t("editor.fill")} value={n.fill} onChange={(v) => v && set("fill", v)} />
        <ColorField
          label={t("track.highlight")}
          value={n.highlight}
          onChange={(v) => v && set("highlight", v)}
        />
      </div>
    </Section>
  );
}
