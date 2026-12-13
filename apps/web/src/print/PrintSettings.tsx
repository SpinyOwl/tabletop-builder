import type { PrintProfile, Project } from "@ttb/core";
import { CheckField, NumberField, Section, SelectField, TextField } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import { useItemUpdate, type ItemRecipe } from "../state/useItemUpdate";
import { DuplexCalibration } from "./DuplexCalibration";
import { PrintCutSettings } from "./PrintCutSettings";
import { PrintMaterialSettings } from "./PrintMaterialSettings";
import { PAPER_SIZES, paperName, type PaperName } from "./paper";
import { TilingPart } from "./TilingPart";
import { TokensPart } from "./TokensPart";

type Edit = (recipe: ItemRecipe<"printProfiles">) => void;

interface PartProps {
  profile: PrintProfile;
  edit: Edit;
}

const PAPERS: PaperName[] = ["a4", "a3", "letter", "legal", "custom"];

function PaperPart({ profile, edit }: PartProps) {
  const { t } = useI18n();
  const name = paperName(profile.paper);
  return (
    <Section title={t("print.paper")}>
      <SelectField
        label={t("print.paperSize")}
        value={name}
        options={PAPERS.map((p) => ({ value: p, label: t(`print.paper.${p}`) }))}
        onChange={(p) => p !== "custom" && edit((d) => void (d.paper = { ...PAPER_SIZES[p] }))}
      />
      {name === "custom" && (
        <>
          <NumberField
            label={t("print.width")}
            unit="mm"
            min={10}
            value={profile.paper.width}
            onChange={(v) => edit((d) => void (d.paper.width = v))}
          />
          <NumberField
            label={t("print.height")}
            unit="mm"
            min={10}
            value={profile.paper.height}
            onChange={(v) => edit((d) => void (d.paper.height = v))}
          />
        </>
      )}
      <SelectField
        label={t("print.orientation")}
        value={profile.orientation}
        options={[
          { value: "portrait", label: t("print.portrait") },
          { value: "landscape", label: t("print.landscape") },
        ]}
        onChange={(v) => edit((d) => void (d.orientation = v))}
      />
    </Section>
  );
}

function LayoutPart({ profile, edit }: PartProps) {
  const { t } = useI18n();
  const mm = (key: "margin" | "gap" | "bleed") => (
    <NumberField
      label={t(`print.${key}`)}
      unit="mm"
      min={0}
      value={profile[key]}
      onChange={(v) => edit((d) => void (d[key] = v))}
    />
  );
  return (
    <Section title={t("print.layout")}>
      {mm("margin")}
      {mm("gap")}
      {mm("bleed")}
      <CheckField
        label={t("print.cropMarks")}
        checked={profile.cropMarks}
        onChange={(v) => edit((d) => void (d.cropMarks = v))}
      />
    </Section>
  );
}

function DuplexPart({ profile, edit }: PartProps) {
  const { t } = useI18n();
  const { duplex } = profile;
  const offset = (axis: "offsetX" | "offsetY") => (
    <NumberField
      label={t(`print.${axis}`)}
      unit="mm"
      step={0.1}
      value={duplex[axis]}
      onChange={(v) => edit((d) => void (d.duplex[axis] = v))}
    />
  );
  return (
    <Section title={t("print.duplex")}>
      <CheckField
        label={t("print.duplexOn")}
        checked={duplex.enabled}
        onChange={(v) => edit((d) => void (d.duplex.enabled = v))}
      />
      {duplex.enabled && (
        <>
          <SelectField
            label={t("print.flip")}
            value={duplex.flip}
            options={[
              { value: "long", label: t("print.flipLong") },
              { value: "short", label: t("print.flipShort") },
            ]}
            onChange={(v) => edit((d) => void (d.duplex.flip = v))}
          />
          {offset("offsetX")}
          {offset("offsetY")}
          <DuplexCalibration profile={profile} edit={edit} />
        </>
      )}
    </Section>
  );
}

const localesValue = (locales: PrintProfile["locales"]) =>
  typeof locales === "string" ? locales : locales[0]!;

function OutputPart({ profile, edit, project }: PartProps & { project: Project }) {
  const { t } = useI18n();
  const locales = [
    { value: "default", label: t("print.localesDefault") },
    { value: "all", label: t("print.localesAll") },
    ...project.locales.map((l) => ({ value: l, label: l })),
  ];
  return (
    <Section title={t("print.output")}>
      <SelectField
        label={t("print.variant")}
        value={profile.variant}
        options={(["full", "lowInk", "bw"] as const).map((v) => ({
          value: v,
          label: t(`print.variant.${v}`),
        }))}
        onChange={(v) => edit((d) => void (d.variant = v))}
      />
      <NumberField
        label={t("print.dpi")}
        step={50}
        min={72}
        max={1200}
        value={profile.dpi}
        onChange={(v) => edit((d) => void (d.dpi = Math.round(v)))}
      />
      <SelectField
        label={t("print.locales")}
        value={localesValue(profile.locales)}
        options={locales}
        onChange={(v) => edit((d) => void (d.locales = v === "default" || v === "all" ? v : [v]))}
      />
      <TextField
        label={t("print.fileNames")}
        value={profile.fileNamePattern}
        onChange={(v) => edit((d) => void (d.fileNamePattern = v))}
      />
    </Section>
  );
}

/** Print profile sidebar: paper, layout, double-sided printing, tokens, cutting, large boards, output. */
export function PrintSettings({ project, profile }: { project: Project; profile: PrintProfile }) {
  const edit = useItemUpdate("printProfiles", profile.id);
  return (
    <div className="inspector">
      <PaperPart profile={profile} edit={edit} />
      <LayoutPart profile={profile} edit={edit} />
      <PrintMaterialSettings project={project} profile={profile} edit={edit} />
      <DuplexPart profile={profile} edit={edit} />
      <TokensPart profile={profile} edit={edit} />
      <PrintCutSettings profile={profile} edit={edit} />
      <TilingPart profile={profile} edit={edit} />
      <OutputPart profile={profile} edit={edit} project={project} />
    </div>
  );
}
