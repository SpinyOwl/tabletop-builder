import { isWholePart, removePart, updatePart, type Component, type Part } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useHotkeyHint } from "../../keymap/useHotkeyLabel";
import { useProjectStore } from "../../state/context";
import { getComponent } from "../commands";
import { useEditor } from "../editorStore";
import { CheckField, Section, SelectField, TextField } from "../fields";
import { makePartFromSelection } from "../parts/partActions";
import { JointSection } from "./JointSection";
import { Hint } from "../../ui/Hint";

interface Props {
  component: Component;
  selection: string[];
}

/** Moving parts belong to cards and sheets; a board has none to make. */
const PARTLESS_KINDS: ReadonlySet<Component["kind"]> = new Set(["board"]);

/** The selected part's fields, or a button that makes the selection a part. */
export function PartSection({ component, selection }: Props) {
  const part = component.parts.find((p) => isWholePart(p, selection));
  if (part) return <PartFields component={component} part={part} />;
  if (PARTLESS_KINDS.has(component.kind)) return null;
  return <MakePart component={component} selection={selection} />;
}

function MakePart({ component, selection }: Props) {
  const store = useProjectStore();
  const { t } = useI18n();
  const hint = useHotkeyHint(t("parts.makeHint"), "editor.makePart");
  const make = () => {
    let ids = selection;
    store.getState().update((d) => {
      ids = makePartFromSelection(d, component.id, selection, t("parts.newName"));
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

function PartFields({ component, part }: { component: Component; part: Part }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const edit = (fn: (c: Component) => void) =>
    store.getState().update((d) => fn(getComponent(d, component.id)!));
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
      <JointSection component={component} part={part} />
    </>
  );
}
