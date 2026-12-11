import { isWholePart, removePart, updatePart, type Template, type Part } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useHotkeyHint } from "../../keymap/useHotkeyLabel";
import { useProjectStore } from "../../state/context";
import { getTemplate } from "../commands";
import { useEditor } from "../editorStore";
import { CheckField, Section, SelectField, TextField } from "../fields";
import { makePartFromSelection } from "../parts/partActions";
import { JointSection } from "./JointSection";
import { Hint } from "../../ui/Hint";

interface Props {
  template: Template;
  selection: string[];
}

/** The selected part's fields, or a button that makes the selection a part. */
export function PartSection({ template, selection }: Props) {
  const part = template.parts.find((p) => isWholePart(p, selection));
  if (part) return <PartFields template={template} part={part} />;
  return <MakePart template={template} selection={selection} />;
}

function MakePart({ template, selection }: Props) {
  const store = useProjectStore();
  const { t } = useI18n();
  const hint = useHotkeyHint(t("parts.makeHint"), "editor.makePart");
  const make = () => {
    let ids = selection;
    store.getState().update((d) => {
      ids = makePartFromSelection(d, template.id, selection, t("parts.newName"));
    });
    useEditor.getState().select(ids);
  };
  return (
    <div className="pad">
      <button type="button" className="btn" title={hint} onClick={make}>
        {t("parts.make")}
      </button>
    </div>
  );
}

function PartFields({ template, part }: { template: Template; part: Part }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const edit = (fn: (c: Template) => void) =>
    store.getState().update((d) => fn(getTemplate(d, template.id)!));
  const outlines = [
    { value: "auto", label: t("parts.outlineAuto") },
    ...part.nodes.map((id) => ({ value: id, label: id })),
  ];
  return (
    <>
      <Section title={t("parts.part")}>
        <TextField
          label={t("common.name")}
          value={part.name}
          onChange={(name) => edit((c) => updatePart(c, part.id, { name }))}
        />
        <SelectField
          label={t("parts.outline")}
          value={part.outline}
          options={outlines}
          onChange={(outline) => edit((c) => updatePart(c, part.id, { outline }))}
        />
        <CheckField
          label={t("parts.separate")}
          checked={part.separate}
          onChange={(separate) => edit((c) => updatePart(c, part.id, { separate }))}
        />
        <Hint text={t("parts.order")} />
        <button type="button" className="btn" onClick={() => edit((c) => removePart(c, part.id))}>
          {t("parts.unmake")}
        </button>
      </Section>
      <JointSection template={template} part={part} />
    </>
  );
}
