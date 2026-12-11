import { useMemo, useState } from "react";
import { useStore } from "zustand";
import {
  COMPONENT_PRESETS,
  type BoardSpec,
  type Component,
  type ComponentKind,
  type Project,
} from "@ttb/core";
import { formatSizeMm } from "../editor/units";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { ComponentPreview } from "../ui/ComponentPreview";
import { Dialog } from "../ui/Dialog";
import { NewBoardForm } from "./NewBoardForm";

const BLANK_KINDS: readonly ComponentKind[] = ["card", "character", "board"];

type BlankInit = Partial<Pick<Component, "shape" | "width" | "height" | "radius">>;

/** Blank tokens come in the three common shapes; a hex is regular, 25 mm across its points. */
const BLANK_TOKENS: readonly { label: "ellipse" | "hexPointy" | "rect"; init: BlankInit }[] = [
  { label: "ellipse", init: { shape: { kind: "ellipse" } } },
  { label: "hexPointy", init: { shape: { kind: "hex", orientation: "pointy" }, width: 21.7 } },
  { label: "rect", init: { shape: { kind: "rect" } } },
];

/** Preset groups in the order the dialog lists them. */
const GROUPS: readonly ("card" | "token" | "character")[] = ["card", "token", "character"];

export type ComponentChoice =
  { preset: string } | { blank: ComponentKind; init?: BlankInit } | { board: BoardSpec };

export function NewComponentDialog({
  onPick,
  onClose,
}: {
  onPick(c: ComponentChoice): void;
  onClose(): void;
}) {
  const { t } = useI18n();
  const project = useStore(useProjectStore(), (s) => s.project)!;
  const [board, setBoard] = useState(false);
  if (board) {
    return (
      <Dialog title={t("board.new")} onClose={onClose}>
        <NewBoardForm onCreate={(spec) => onPick({ board: spec })} onCancel={onClose} />
      </Dialog>
    );
  }
  return (
    <Dialog title={t("project.newComponent")} onClose={onClose} wide>
      <PresetGroups project={project} onPick={(id) => onPick({ preset: id })} />
      <h3 className="label">{t("project.blank")}</h3>
      <div className="toolbar">
        {BLANK_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            className="btn small"
            onClick={() => (k === "board" ? setBoard(true) : onPick({ blank: k }))}
          >
            + {t(`kind.${k}`)}
          </button>
        ))}
        {BLANK_TOKENS.map(({ label, init }) => (
          <button
            key={label}
            type="button"
            className="btn small"
            onClick={() => onPick({ blank: "token", init })}
          >
            + {t("kind.token")} · {t(`shape.${label}`).toLowerCase()}
          </button>
        ))}
      </div>
    </Dialog>
  );
}

/** Presets grouped by kind, each with a drawn preview and its size. */
function PresetGroups({ project, onPick }: { project: Project; onPick(id: string): void }) {
  const { t, locale } = useI18n();
  const built = useMemo(() => COMPONENT_PRESETS.map((p) => ({ ...p, sample: p.build() })), []);
  return GROUPS.map((kind) => (
    <section key={kind} className="preset-group">
      <h3 className="label">{t(`project.group.${kind}`)}</h3>
      <div className="preset-row">
        {built
          .filter((p) => p.kind === kind)
          .map((p) => (
            <button key={p.id} type="button" className="preset" onClick={() => onPick(p.id)}>
              <span className="preset-thumb" aria-hidden>
                <ComponentPreview project={project} component={p.sample} idPrefix={`np${p.id}_`} />
              </span>
              <strong>{p.name[locale]}</strong>
              <span className="muted">{formatSizeMm(p.sample.width, p.sample.height, t)}</span>
            </button>
          ))}
      </div>
    </section>
  ));
}
