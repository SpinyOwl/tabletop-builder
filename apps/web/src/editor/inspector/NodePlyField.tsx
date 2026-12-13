import { moveToNewPly, moveToPly, plyOf, plyStack, type Template } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { SelectField } from "../fields";
import { usePlyEditor } from "../plies/plyStore";

interface Props {
  template: Template;
  selection: string[];
  /** Applies a change to the stored template. */
  edit(fn: (c: Template) => void): void;
}

const NEW = "__new";

/** The layer the selected elements sit on; picking another moves them there. */
export function NodePlyField({ template, selection, edit }: Props) {
  const { t } = useI18n();
  const stack = plyStack(template);
  if (stack.length < 2) return null;
  const plies = new Set(selection.map((id) => plyOf(template, id)?.id));
  const current = plies.size === 1 ? ([...plies][0] ?? "") : "";
  const options = [
    ...(current ? [] : [{ value: "", label: t("plies.mixed") }]),
    ...[...stack].reverse().map((l) => ({ value: l.ply.id, label: l.ply.name })),
    { value: NEW, label: t("plies.toNew") },
  ];
  const pick = (value: string) => {
    let target = value;
    edit((c) => {
      if (value === NEW) target = moveToNewPly(c, selection, { name: t("plies.newName") });
      else if (value) moveToPly(c, selection, value);
    });
    if (target) usePlyEditor.getState().setActive(target);
  };
  return (
    <div className="pad">
      <SelectField label={t("plies.ofElement")} value={current} options={options} onChange={pick} />
    </div>
  );
}
