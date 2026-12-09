import type { Effect, Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { ColorField, NumberField, Section } from "../fields";
import type { Setter } from "./types";

export function EffectsSection({ node, set }: { node: Node; set: Setter }) {
  const { t } = useI18n();
  const update = (i: number, e: Effect | null) => {
    const next = [...node.effects];
    if (e) next[i] = e;
    else next.splice(i, 1);
    set("effects", next);
  };
  return (
    <Section
      title={t("editor.effects")}
      defaultOpen={node.effects.length > 0}
      summary={
        node.effects.length
          ? node.effects.map((e) => t(`effect.${e.type}`)).join(", ")
          : t("common.none")
      }
    >
      {node.effects.map((e, i) => (
        <div key={i} className="effect">
          <div className="effect-head">
            <strong>{t(`effect.${e.type}`)}</strong>
            <button
              type="button"
              className="icon-btn"
              title={t("common.delete")}
              onClick={() => update(i, null)}
            >
              ✕
            </button>
          </div>
          {e.type === "shadow" && (
            <div className="f-pair">
              <NumberField
                label="dx"
                unit="mm"
                step={0.1}
                value={e.dx}
                onChange={(v) => update(i, { ...e, dx: v })}
              />
              <NumberField
                label="dy"
                unit="mm"
                step={0.1}
                value={e.dy}
                onChange={(v) => update(i, { ...e, dy: v })}
              />
            </div>
          )}
          {(e.type === "shadow" || e.type === "glow") && (
            <>
              <NumberField
                label={t("editor.blur")}
                unit="mm"
                step={0.1}
                min={0}
                value={e.blur}
                onChange={(v) => update(i, { ...e, blur: Math.max(0, v) })}
              />
              <ColorField
                label={t("editor.color")}
                value={e.color}
                onChange={(v) => v && update(i, { ...e, color: v })}
              />
            </>
          )}
          {e.type === "blur" && (
            <NumberField
              label={t("editor.blur")}
              unit="mm"
              step={0.1}
              min={0}
              value={e.radius}
              onChange={(v) => update(i, { ...e, radius: Math.max(0, v) })}
            />
          )}
        </div>
      ))}
      <div className="toolbar">
        <button
          type="button"
          className="btn small"
          onClick={() =>
            set("effects", [
              ...node.effects,
              { type: "shadow", dx: 0.4, dy: 0.4, blur: 0.8, color: "rgba(0,0,0,0.45)" },
            ])
          }
        >
          + {t("effect.shadow")}
        </button>
        <button
          type="button"
          className="btn small"
          onClick={() =>
            set("effects", [...node.effects, { type: "glow", blur: 1.2, color: "#ffd75e" }])
          }
        >
          + {t("effect.glow")}
        </button>
      </div>
    </Section>
  );
}
