import type { PrintProfile } from "@ttb/core";
import { CheckField, NumberField, Section, SelectField } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import type { ItemRecipe } from "../state/useItemUpdate";
import { Hint } from "../ui/Hint";

interface Props {
  profile: PrintProfile;
  edit: (recipe: ItemRecipe<"printProfiles">) => void;
}

type Flag = "marks" | "assembly" | "rotate";

/** «Большие поля»: how a component larger than the paper prints. */
export function TilingPart({ profile, edit }: Props) {
  const { t } = useI18n();
  const { tiling } = profile;
  const flag = (key: Flag) => (
    <CheckField
      label={t(`print.tiling.${key}`)}
      checked={tiling[key]}
      onChange={(v) => edit((d) => void (d.tiling[key] = v))}
    />
  );
  return (
    <Section title={t("print.tiling")}>
      <SelectField
        label={t("print.tiling.mode")}
        value={tiling.fullPage ? "fullPage" : tiling.join}
        options={(["overlap", "butt", "fullPage"] as const).map((v) => ({
          value: v,
          label: t(`print.tiling.${v}`),
        }))}
        onChange={(v) =>
          edit((d) => {
            d.tiling.fullPage = v === "fullPage";
            if (v !== "fullPage") d.tiling.join = v;
          })
        }
      />
      {!tiling.fullPage && (
        <>
          {tiling.join === "overlap" && (
            <NumberField
              label={t("print.tiling.overlapWidth")}
              unit="mm"
              min={0}
              value={tiling.overlap}
              onChange={(v) => edit((d) => void (d.tiling.overlap = v))}
            />
          )}
          {flag("marks")}
          {flag("assembly")}
          {flag("rotate")}
        </>
      )}
      <Hint text={t(tiling.fullPage ? "print.tiling.fullPageHint" : "print.tiling.hint")} />
    </Section>
  );
}
