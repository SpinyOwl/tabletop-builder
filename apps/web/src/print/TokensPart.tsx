import type { PrintProfile } from "@ttb/core";
import { Section, SelectField } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import type { ItemRecipe } from "../state/useItemUpdate";
import { Hint } from "../ui/Hint";

interface Props {
  profile: PrintProfile;
  edit: (recipe: ItemRecipe<"printProfiles">) => void;
}

/** «Жетоны на листе»: whether round and hex tokens pack tightly or keep the card grid. */
export function TokensPart({ profile, edit }: Props) {
  const { t } = useI18n();
  return (
    <Section title={t("print.tokens")}>
      <SelectField
        label={t("print.packing")}
        value={profile.packing}
        options={(["tight", "grid"] as const).map((v) => ({
          value: v,
          label: t(`print.packing.${v}`),
        }))}
        onChange={(v) => edit((d) => void (d.packing = v))}
      />
      <Hint text={t("print.tokens.hint")} />
    </Section>
  );
}
