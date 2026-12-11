import { useState } from "react";
import type { PrintProfile } from "@ttb/core";
import { NumberField } from "../editor/fields";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import type { ItemRecipe } from "../state/useItemUpdate";
import { Hint } from "../ui/Hint";

interface Props {
  profile: PrintProfile;
  edit(recipe: ItemRecipe<"printProfiles">): void;
}

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Duplex calibration: download the test sheet, print it on both sides,
 * read the back rulers under the front lines and add the readings to the offset.
 */
export function DuplexCalibration({ profile, edit }: Props) {
  const { t } = useI18n();
  const platform = usePlatform();
  const [reading, setReading] = useState({ x: 0, y: 0 });

  const download = async () => {
    const { calibrationPdf } = await import("../export/calibrationPdf");
    const bytes = await calibrationPdf(profile);
    await platform.files.saveAs(t("print.calibrationFile"), bytes, "application/pdf");
  };

  const apply = () => {
    edit((d) => {
      d.duplex.offsetX = round(d.duplex.offsetX + reading.x);
      d.duplex.offsetY = round(d.duplex.offsetY + reading.y);
    });
    setReading({ x: 0, y: 0 });
  };

  return (
    <div className="calibration">
      <Hint text={t("print.calibrationHint")} />
      <button type="button" className="btn" onClick={() => void download()}>
        {t("print.calibrationDownload")}
      </button>
      <NumberField
        label={t("print.readingX")}
        unit="mm"
        step={0.5}
        value={reading.x}
        onChange={(x) => setReading((r) => ({ ...r, x }))}
      />
      <NumberField
        label={t("print.readingY")}
        unit="mm"
        step={0.5}
        value={reading.y}
        onChange={(y) => setReading((r) => ({ ...r, y }))}
      />
      <button
        type="button"
        className="btn"
        disabled={reading.x === 0 && reading.y === 0}
        onClick={apply}
      >
        {t("print.applyReading")}
      </button>
    </div>
  );
}
