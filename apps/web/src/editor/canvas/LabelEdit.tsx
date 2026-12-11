import {
  cellKey,
  findNode,
  spaceLabel,
  trackSpaces,
  type GroupNode,
  type Project,
} from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { useEditor, type ActiveSpace } from "../editorStore";
import { cellCentreIn, type ActiveCell } from "../grid/brush";
import { cellTextSetter } from "../grid/linkedCells";
import { cellName } from "../grid/readout";
import { nodeSetter } from "../inspector/types";
import { withSpaceLabel } from "../track/trackPath";
import { InlineLabel } from "./InlineLabel";
import { fromNodeSpace } from "./nodeSpace";

/** What can be labelled in place: a track space or a map cell. */
export type LabelTarget = ActiveSpace | ActiveCell;

interface EditProps {
  /** The edited side as the canvas draws it (linked tables applied). */
  root: GroupNode;
  frameX: number;
  componentId: string;
  update(recipe: (draft: Project) => void): void;
  onClose(): void;
}

/** Edits one node the way the inspector does. */
function useNodeSetter({ update, componentId }: EditProps, id: string) {
  const side = useEditor((s) => s.side);
  return nodeSetter(update, componentId, side, [id]);
}

/** The text of a track space, edited just below the space. */
function SpaceLabelEdit({ space, ...props }: EditProps & { space: ActiveSpace }) {
  const { t } = useI18n();
  const set = useNodeSetter(props, space.trackId);
  const { root, frameX, onClose } = props;
  const node = findNode(root, space.trackId);
  const centre = node?.type === "track" ? trackSpaces(node)[space.index] : undefined;
  if (node?.type !== "track" || !centre) return null;
  return (
    <InlineLabel
      at={fromNodeSpace(root, node, { x: centre.x, y: centre.y + node.size / 2 })}
      frameX={frameX}
      label={t("track.space", { number: spaceLabel({ ...node, labels: [] }, space.index) })}
      value={node.labels[space.index] ?? ""}
      onSave={(text) => set("labels", withSpaceLabel(node.labels, space.index, text))}
      onClose={onClose}
    />
  );
}

/** The label of a map cell, edited over the cell. */
function CellLabelEdit({ cell, ...props }: EditProps & { cell: ActiveCell }) {
  const { t } = useI18n();
  const store = useProjectStore();
  const set = useNodeSetter(props, cell.gridId);
  const { root, frameX, onClose } = props;
  const grid = findNode(root, cell.gridId);
  if (grid?.type !== "grid") return null;
  const write = cellTextSetter({ grid, cell, set, updateProject: store.getState().update });
  return (
    <InlineLabel
      at={cellCentreIn(root, { grid, cell })}
      frameX={frameX}
      label={t("cell.title", { name: cellName({ grid, cell }) })}
      value={grid.cells[cellKey(cell)]?.label ?? ""}
      onSave={(text) => write("label", text)}
      onClose={onClose}
    />
  );
}

/** The label being edited in place on the canvas, if any. */
export function LabelEdit({ target, ...props }: EditProps & { target: LabelTarget | null }) {
  if (!target) return null;
  if ("trackId" in target) return <SpaceLabelEdit space={target} {...props} />;
  return <CellLabelEdit cell={target} {...props} />;
}
