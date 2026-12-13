import { projectMaterials } from "./materials";
import { type PlyMaterial, type PrintProfile, type Project } from "@ttb/core";
import { CheckField, NumberField, Section, SelectField } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import type { ItemRecipe } from "../state/useItemUpdate";
import { Hint } from "../ui/Hint";
import { PAPER_SIZES, paperName, type PaperName } from "./paper";

type Edit = (recipe: ItemRecipe<"printProfiles">) => void;

const PAPERS = Object.keys(PAPER_SIZES) as Exclude<PaperName, "custom">[];
const SAME = "profile";

function MaterialFields({
  profile,
  material,
  edit,
}: {
  profile: PrintProfile;
  material: PlyMaterial;
  edit: Edit;
}) {
  const { t } = useI18n();
  const own = profile.materials[material];
  const set = (patch: Partial<NonNullable<typeof own>>) =>
    edit((d) => void (d.materials[material] = { print: true, ...d.materials[material], ...patch }));
  const paper = own?.paper ? paperName(own.paper) : SAME;
  return (
    <div className="material-group" role="group" aria-label={t(`plies.material.${material}`)}>
      <CheckField
        label={t("print.materialPrint", { material: t(`plies.material.${material}`) })}
        checked={own?.print ?? true}
        onChange={(print) => set({ print })}
      />
      <SelectField
        label={t("print.paperSize")}
        value={paper === "custom" ? SAME : paper}
        options={[
          { value: SAME, label: t("print.materialSamePaper") },
          ...PAPERS.map((p) => ({ value: p, label: t(`print.paper.${p}`) })),
        ]}
        onChange={(p) => set({ paper: p === SAME ? undefined : { ...PAPER_SIZES[p] } })}
      />
      <NumberField
        label={t("print.margin")}
        unit="mm"
        min={0}
        value={own?.margin ?? profile.margin}
        onChange={(margin) => set({ margin })}
      />
    </div>
  );
}

/** Layered cards print one PDF per material: whether each prints, on what paper, with what margin. */
export function PrintMaterialSettings({
  project,
  profile,
  edit,
}: {
  project: Project;
  profile: PrintProfile;
  edit: Edit;
}) {
  const { t } = useI18n();
  const materials = projectMaterials(project);
  if (!materials.length) return null;
  return (
    <Section title={t("print.materials")}>
      {materials.map((m) => (
        <MaterialFields key={m} profile={profile} material={m} edit={edit} />
      ))}
      <Hint text={t("print.materialsHint")} />
    </Section>
  );
}
