import {
  CARD_SIZES,
  findNode,
  findParent,
  parseRichText,
  richTextToMarkup,
  type Component,
  type Effect,
  type Node,
} from "@ttb/core";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { getComponent, getPath, setNodeProp, sideRoot } from "./commands";
import { useEditor } from "./editorStore";
import { FONTS } from "./fonts";
import { CheckField, ColorField, NumberField, Section, SelectField, TextField } from "./fields";

export function Inspector({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const { selection, side } = useEditor();
  const component = getComponent(project, componentId)!;
  const root = sideRoot(component, side);
  const nodes = root ? selection.map((id) => findNode(root, id)).filter((n): n is Node => !!n) : [];

  if (nodes.length === 0) return <ComponentInspector component={component} />;
  return <NodeInspector component={component} nodes={nodes} />;
}

function useSetter(componentId: string) {
  const store = useProjectStore();
  const { side, selection } = useEditor();
  return (path: string, value: unknown, ids = selection) =>
    store
      .getState()
      .update((d) => setNodeProp(getComponent(d, componentId)!, side, ids, path, value));
}

function ComponentInspector({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const set = (fn: (c: Component) => void) =>
    store.getState().update((d) => fn(getComponent(d, component.id)!));
  const preset =
    CARD_SIZES.find((p) => p.width === component.width && p.height === component.height)?.id ??
    "custom";

  return (
    <div className="inspector">
      <Section title={t("editor.component")}>
        <TextField
          label={t("common.name")}
          value={component.name}
          onChange={(v) => set((c) => void (c.name = v))}
        />
        <SelectField
          label={t("editor.sizePreset")}
          value={preset}
          options={[
            ...CARD_SIZES.map((p) => ({ value: p.id, label: `${p.label} ${p.width}×${p.height}` })),
            { value: "custom", label: t("editor.custom") },
          ]}
          onChange={(id) => {
            const p = CARD_SIZES.find((x) => x.id === id);
            if (p) set((c) => void ((c.width = p.width), (c.height = p.height)));
          }}
        />
        <div className="f-pair">
          <NumberField
            label="W"
            unit="mm"
            value={component.width}
            min={1}
            onChange={(v) => v > 0 && set((c) => void (c.width = v))}
          />
          <NumberField
            label="H"
            unit="mm"
            value={component.height}
            min={1}
            onChange={(v) => v > 0 && set((c) => void (c.height = v))}
          />
        </div>
        <NumberField
          label={t("editor.radius")}
          unit="mm"
          value={component.radius}
          min={0}
          onChange={(v) => set((c) => void (c.radius = Math.max(0, v)))}
        />
        <div className="f-pair">
          <NumberField
            label={t("editor.bleed")}
            unit="mm"
            value={component.bleed}
            min={0}
            onChange={(v) => set((c) => void (c.bleed = Math.max(0, v)))}
          />
          <NumberField
            label={t("editor.safe")}
            unit="mm"
            value={component.safe}
            min={0}
            onChange={(v) => set((c) => void (c.safe = Math.max(0, v)))}
          />
        </div>
      </Section>
      <p className="muted pad small">{t("editor.hintSelect")}</p>
    </div>
  );
}

function NodeInspector({ component, nodes }: { component: Component; nodes: Node[] }) {
  const { t } = useI18n();
  const set = useSetter(component.id);
  const { side } = useEditor();
  const n = nodes[0]!;
  const multi = nodes.length > 1;
  const common = (path: string) => {
    const v = getPath(n, path);
    return nodes.every((x) => getPath(x, path) === v) ? v : undefined;
  };
  const hasStyle = nodes.every((x) => "style" in x);
  const root = sideRoot(component, side)!;
  const siblings = findParent(root, n.id)?.parent.children.filter((s) => s.id !== n.id) ?? [];

  return (
    <div className="inspector">
      <Section title={multi ? t("editor.selected", { count: nodes.length }) : t(`node.${n.type}`)}>
        {!multi && (
          <TextField
            label={t("common.name")}
            value={n.name ?? ""}
            onChange={(v) => set("name", v || undefined)}
          />
        )}
        <div className="f-pair">
          <NumberField
            label="X"
            unit="mm"
            value={common("transform.x") as number | undefined}
            onChange={(v) => set("transform.x", v)}
          />
          <NumberField
            label="Y"
            unit="mm"
            value={common("transform.y") as number | undefined}
            onChange={(v) => set("transform.y", v)}
          />
        </div>
        {!multi && <SizeFields node={n} set={set} />}
        <div className="f-pair">
          <NumberField
            label={t("editor.rotate")}
            unit="°"
            step={1}
            value={common("transform.rotate") as number | undefined}
            onChange={(v) => set("transform.rotate", v)}
          />
          <NumberField
            label={t("editor.opacity")}
            unit="%"
            step={5}
            min={0}
            max={100}
            value={
              hasStyle ? ((common("style.opacity") as number | undefined) ?? 1) * 100 : undefined
            }
            onChange={(v) => hasStyle && set("style.opacity", Math.min(1, Math.max(0, v / 100)))}
          />
        </div>
      </Section>

      {hasStyle && (
        <Section title={t("editor.style")}>
          <ColorField
            label={t("editor.fill")}
            value={common("style.fill") as string | undefined}
            onChange={(v) => set("style.fill", v)}
          />
          <ColorField
            label={t("editor.stroke")}
            value={common("style.stroke") as string | undefined}
            onChange={(v) => set("style.stroke", v)}
          />
          <div className="f-pair">
            <NumberField
              label={t("editor.strokeWidth")}
              unit="mm"
              step={0.1}
              min={0}
              value={common("style.strokeWidth") as number | undefined}
              placeholder="0.25"
              onChange={(v) => set("style.strokeWidth", Math.max(0, v))}
            />
            {n.type === "rect" && (
              <NumberField
                label={t("editor.radius")}
                unit="mm"
                min={0}
                value={common("style.radius") as number | undefined}
                placeholder="0"
                onChange={(v) => set("style.radius", Math.max(0, v))}
              />
            )}
          </div>
        </Section>
      )}

      {!multi && n.type === "text" && <TextSection node={n} set={set} />}
      {!multi && n.type === "image" && (
        <Section title={t("node.image")}>
          <SelectField
            label={t("editor.fit")}
            value={n.fit}
            options={(["cover", "contain", "fill"] as const).map((v) => ({
              value: v,
              label: t(`fit.${v}`),
            }))}
            onChange={(v) => set("fit", v)}
          />
        </Section>
      )}
      {!multi && n.type === "repeat" && (
        <Section title={t("node.repeat")}>
          <NumberField
            label={t("editor.count")}
            step={1}
            min={0}
            value={n.count}
            onChange={(v) => set("count", Math.max(0, Math.round(v)))}
          />
          <TextField
            label={t("editor.countFrom")}
            value={n.bind.count?.kind === "template" ? n.bind.count.template : ""}
            onChange={(v) => set("bind.count", v ? { kind: "template", template: v } : undefined)}
          />
          <SelectField
            label={t("editor.layout")}
            value={n.layout}
            options={(["row", "column", "arc"] as const).map((v) => ({
              value: v,
              label: t(`layout.${v}`),
            }))}
            onChange={(v) => set("layout", v)}
          />
          <NumberField
            label={t("editor.spacing")}
            unit="mm"
            value={n.spacing}
            onChange={(v) => set("spacing", v)}
          />
        </Section>
      )}
      {!multi && n.type === "gear" && (
        <Section title={t("node.gear")}>
          <NumberField
            label={t("editor.teeth")}
            step={1}
            min={3}
            value={n.teeth}
            onChange={(v) => set("teeth", Math.max(3, Math.round(v)))}
          />
          <div className="f-pair">
            <NumberField
              label="R"
              unit="mm"
              value={n.outerR}
              min={1}
              onChange={(v) => v > 0 && set("outerR", v)}
            />
            <NumberField
              label="r"
              unit="mm"
              value={n.innerR}
              min={1}
              onChange={(v) => v > 0 && set("innerR", v)}
            />
          </div>
        </Section>
      )}
      {!multi && n.type === "grid" && (
        <Section title={t("node.grid")}>
          <SelectField
            label={t("editor.gridKind")}
            value={n.kind}
            options={[
              { value: "square", label: t("grid.square") },
              { value: "hex", label: t("grid.hex") },
            ]}
            onChange={(v) => set("kind", v)}
          />
          <div className="f-pair">
            <NumberField
              label={t("editor.cols")}
              step={1}
              min={1}
              value={n.cols}
              onChange={(v) => set("cols", Math.max(1, Math.round(v)))}
            />
            <NumberField
              label={t("editor.rows")}
              step={1}
              min={1}
              value={n.rows}
              onChange={(v) => set("rows", Math.max(1, Math.round(v)))}
            />
          </div>
          <NumberField
            label={t("editor.cell")}
            unit="mm"
            value={n.cell}
            min={1}
            onChange={(v) => v > 0 && set("cell", v)}
          />
          <CheckField
            label={t("editor.numbering")}
            checked={n.numbering}
            onChange={(v) => set("numbering", v)}
          />
        </Section>
      )}

      {!multi && siblings.length > 0 && (
        <Section title={t("editor.mask")}>
          <SelectField
            label={t("editor.maskShape")}
            value={n.mask ?? ""}
            options={[
              { value: "", label: "—" },
              ...siblings.map((s) => ({ value: s.id, label: s.name || t(`node.${s.type}`) })),
            ]}
            onChange={(v) => set("mask", v || undefined)}
          />
          {n.mask && (
            <SelectField
              label={t("editor.maskMode")}
              value={n.maskMode}
              options={[
                { value: "alpha", label: t("mask.alpha") },
                { value: "subtract", label: t("mask.subtract") },
              ]}
              onChange={(v) => set("maskMode", v)}
            />
          )}
        </Section>
      )}

      {!multi && <EffectsSection node={n} set={set} />}

      <Section title={t("editor.export")}>
        <div className="f-checks">
          {(["print", "digital", "guide", "lowInk"] as const).map((k) => (
            <CheckField
              key={k}
              label={t(`flag.${k}`)}
              checked={!!common(`export.${k}`)}
              onChange={(v) => set(`export.${k}`, v)}
            />
          ))}
        </div>
      </Section>
    </div>
  );
}

type Set = (path: string, value: unknown) => void;

function SizeFields({ node, set }: { node: Node; set: Set }) {
  if (node.type === "rect" || node.type === "ellipse" || node.type === "image") {
    return (
      <div className="f-pair">
        <NumberField
          label="W"
          unit="mm"
          value={node.w}
          min={0.1}
          onChange={(v) => v > 0 && set("w", v)}
        />
        <NumberField
          label="H"
          unit="mm"
          value={node.h}
          min={0.1}
          onChange={(v) => v > 0 && set("h", v)}
        />
      </div>
    );
  }
  if (node.type === "text") {
    return (
      <div className="f-pair">
        <NumberField
          label="W"
          unit="mm"
          value={node.box.w}
          min={0.1}
          onChange={(v) => v > 0 && set("box.w", v)}
        />
        <NumberField
          label="H"
          unit="mm"
          value={node.box.h}
          min={0.1}
          onChange={(v) => v > 0 && set("box.h", v)}
        />
      </div>
    );
  }
  return null;
}

function TextSection({ node, set }: { node: Extract<Node, { type: "text" }>; set: Set }) {
  const { t } = useI18n();
  const ts = node.textStyle;
  return (
    <Section title={t("node.text")}>
      <TextField
        label={t("editor.content")}
        multiline
        value={richTextToMarkup(node.content)}
        onChange={(v) => set("content", parseRichText(v))}
      />
      <p className="muted small">{t("editor.markupHint")}</p>
      <SelectField
        label={t("editor.font")}
        value={ts.font}
        options={FONTS.map((f) => ({ value: f, label: f }))}
        onChange={(v) => set("textStyle.font", v)}
      />
      <div className="f-pair">
        <NumberField
          label={t("editor.fontSize")}
          unit="mm"
          step={0.1}
          min={0.5}
          value={ts.size}
          onChange={(v) => v > 0 && set("textStyle.size", v)}
        />
        <NumberField
          label={t("editor.weight")}
          step={100}
          min={100}
          max={900}
          value={ts.weight}
          onChange={(v) =>
            set("textStyle.weight", Math.min(900, Math.max(100, Math.round(v / 100) * 100)))
          }
        />
      </div>
      <ColorField
        label={t("editor.color")}
        value={ts.fill}
        onChange={(v) => v && set("textStyle.fill", v)}
      />
      <div className="f-pair">
        <SelectField
          label={t("editor.align")}
          value={ts.align}
          options={(["start", "center", "end", "justify"] as const).map((v) => ({
            value: v,
            label: t(`align.${v}`),
          }))}
          onChange={(v) => set("textStyle.align", v)}
        />
        <SelectField
          label={t("editor.valign")}
          value={ts.valign}
          options={(["top", "middle", "bottom"] as const).map((v) => ({
            value: v,
            label: t(`valign.${v}`),
          }))}
          onChange={(v) => set("textStyle.valign", v)}
        />
      </div>
      <div className="f-pair">
        <NumberField
          label={t("editor.lineHeight")}
          step={0.05}
          min={0.5}
          value={ts.lineHeight}
          onChange={(v) => v > 0 && set("textStyle.lineHeight", v)}
        />
        <SelectField
          label={t("editor.overflow")}
          value={node.box.fit}
          options={(["none", "shrink", "grow"] as const).map((v) => ({
            value: v,
            label: t(`overflow.${v}`),
          }))}
          onChange={(v) => set("box.fit", v)}
        />
      </div>
    </Section>
  );
}

function EffectsSection({ node, set }: { node: Node; set: Set }) {
  const { t } = useI18n();
  const update = (i: number, e: Effect | null) => {
    const next = [...node.effects];
    if (e) next[i] = e;
    else next.splice(i, 1);
    set("effects", next);
  };
  return (
    <Section title={t("editor.effects")}>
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
