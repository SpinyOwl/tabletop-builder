import { parseRichText, richTextToMarkup, type Node } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { ColorField, NumberField, Section, SelectField, TextField } from "../fields";
import { FontField } from "./FontField";
import { IconInsertField } from "./TextLinkFields";
import type { Setter } from "./types";
import { Hint } from "../../ui/Hint";

export function TextSection({ node, set }: { node: Extract<Node, { type: "text" }>; set: Setter }) {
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
      <Hint text={t("editor.markupHint")} />
      <IconInsertField node={node} set={set} />
      <FontField value={ts.font} onChange={(v) => set("textStyle.font", v)} />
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
        <NumberField
          label={t("editor.letterSpacing")}
          unit="mm"
          step={0.05}
          value={ts.letterSpacing}
          onChange={(v) => set("textStyle.letterSpacing", v)}
        />
      </div>
      <div className="f-pair">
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
