import type { PrintProfile } from "@ttb/core";
import { CheckField, Section } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import type { ItemRecipe } from "../state/useItemUpdate";
import { Hint } from "../ui/Hint";

interface Props {
  profile: PrintProfile;
  edit: (recipe: ItemRecipe<"printProfiles">) => void;
}

/** Cutting: plotter files next to the PDF and a cut page after each sheet. */
export function PrintCutSettings({ profile, edit }: Props) {
  const { t } = useI18n();
  const { cut } = profile;
  return (
    <Section title={t("print.cut")}>
      <CheckField
        label={t("print.cutFiles")}
        checked={cut.files}
        onChange={(v) => edit((d) => void (d.cut.files = v))}
      />
      <CheckField
        label={t("print.cutPage")}
        checked={cut.pdfPage}
        onChange={(v) => edit((d) => void (d.cut.pdfPage = v))}
      />
      <Hint text={t("print.cutHint")} />
    </Section>
  );
}
