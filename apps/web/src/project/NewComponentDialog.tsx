import { useState } from "react";
import { COMPONENT_PRESETS, type BoardSpec, type Component, type ComponentKind } from "@ttb/core";
import { Dialog } from "../ui/Dialog";
import { useI18n } from "../i18n/useI18n";
import { NewBoardForm } from "./NewBoardForm";

const BLANK_KINDS: readonly ComponentKind[] = ["card", "character", "board"];

type BlankInit = Partial<Pick<Component, "shape" | "width" | "height" | "radius">>;

/** Blank tokens come in the three common shapes; a hex is regular, 25 mm across its points. */
const BLANK_TOKENS: readonly { label: "ellipse" | "hexPointy" | "rect"; init: BlankInit }[] = [
  { label: "ellipse", init: { shape: { kind: "ellipse" } } },
  { label: "hexPointy", init: { shape: { kind: "hex", orientation: "pointy" }, width: 21.7 } },
  { label: "rect", init: { shape: { kind: "rect" } } },
];

export type ComponentChoice =
  { preset: string } | { blank: ComponentKind; init?: BlankInit } | { board: BoardSpec };

export function NewComponentDialog({
  onPick,
  onClose,
}: {
  onPick(c: ComponentChoice): void;
  onClose(): void;
}) {
  const { t, locale } = useI18n();
  const [board, setBoard] = useState(false);
  if (board) {
    return (
      <Dialog title={t("board.new")} onClose={onClose}>
        <NewBoardForm onCreate={(spec) => onPick({ board: spec })} />
      </Dialog>
    );
  }
  return (
    <Dialog title={t("project.newComponent")} onClose={onClose}>
      <h3 className="label">{t("project.presets")}</h3>
      <div className="preset-row">
        {COMPONENT_PRESETS.map((p) => {
          const c = p.build();
          return (
            <button
              key={p.id}
              type="button"
              className="preset"
              onClick={() => onPick({ preset: p.id })}
            >
              <strong>{p.name[locale]}</strong>
              <span className="muted mono">
                {t(`kind.${p.kind}`)} · {c.width} × {c.height}
              </span>
            </button>
          );
        })}
      </div>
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
