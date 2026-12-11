import { spaceLabel, type TrackNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Section, TextField } from "../fields";
import { useEditor } from "../editorStore";
import { withSpaceLabel } from "../track/trackPath";
import type { Setter } from "./types";

/** The track space clicked on the canvas: its own text instead of the number. */
export function SpaceSection({ node, set }: { node: TrackNode; set: Setter }) {
  const { t } = useI18n();
  const active = useEditor((s) => s.activeSpace);
  if (active?.trackId !== node.id) return null;
  const number = spaceLabel({ ...node, labels: [] }, active.index);
  return (
    <Section title={t("track.space", { number })}>
      <TextField
        label={t("track.spaceLabel")}
        value={node.labels[active.index] ?? ""}
        onChange={(v) => set("labels", withSpaceLabel(node.labels, active.index, v))}
      />
    </Section>
  );
}
