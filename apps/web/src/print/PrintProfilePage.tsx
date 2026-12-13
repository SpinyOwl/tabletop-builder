import { useMemo, useState, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type { PlyMaterial, PrintProfile, Project } from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { ZoomIn } from "lucide-react";
import { Icon } from "../ui/Icon";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { useProblems } from "../workbench/problemText";
import { Slot } from "../workbench/slots";
import { ExportBar } from "./ExportBar";
import { defaultTarget, parseTarget, targetOptions, targetValue } from "./exportTargets";
import { printCount } from "./pageText";
import { PrintTargetList } from "./PrintTargetList";
import { PrintSettings } from "./PrintSettings";
import { SheetPreview } from "./SheetPreview";
import { SheetViewer } from "./SheetViewer";
import { usePrintPreview } from "./usePrintPreview";
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
import { SHEET_SCALE, useSheetScale } from "./useSheetScale";

/** The target picked in the tool bar, kept in the tab's URL (?of=deck:<id>). */
function useTarget(project: Project) {
  const [params, setParams] = useSearchParams();
  const value = params.get("of");
  const target = value ? parseTarget(project, value) : defaultTarget(project);
  const choose = (next: string) => setParams({ of: next }, { replace: true });
  return { target, choose };
}

/** Which material's PDF the preview shows, when layered cards print on several. */
function MaterialSwitch(props: {
  materials: PlyMaterial[];
  value: PlyMaterial;
  onChange(material: PlyMaterial): void;
}) {
  const { t } = useI18n();
  return (
    <div className="seg" role="group" aria-label={t("print.materialShown")}>
      {props.materials.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={m === props.value}
          onClick={() => props.onChange(m)}
        >
          {t(`plies.material.${m}`)}
        </button>
      ))}
    </div>
  );
}

function PrintProfileView({ project, profile }: { project: Project; profile: PrintProfile }) {
  const { t, locale: language } = useI18n();
  const { target, choose } = useTarget(project);
  const [locale, setLocale] = useState(project.defaultLocale);
  const [asked, setAsked] = useState<PlyMaterial>();
  const { pages, cards, unfit, materials, material } = usePrintPreview(
    project,
    profile,
    target,
    locale,
    asked,
  );
  const problems = useProblems(project).length + unfit;
  const [viewing, setViewing] = useState<number | null>(null);
  const [scale, setScale] = useSheetScale();
  const paper = pages[0]?.sheet.paper;
  const cutLines = profile.cut.files || profile.cut.pdfPage;
  const editorBase = useRenderContext(project, "s");
  const base = useMemo(
    () => ({ ...editorBase, target: "print" as const, variant: profile.variant }),
    [editorBase, profile.variant],
  );

  return (
    <div className="deck-view print-layout">
      <div className="etool" role="toolbar" aria-label={t("print.tools")} data-tour="print-tools">
        <LocaleSwitch locales={project.locales} value={locale} onChange={setLocale} />
        {materials.length > 1 && (
          <MaterialSwitch materials={materials} value={material} onChange={setAsked} />
        )}
        <ToolbarOverflow align="end">
          <span className="muted tb-count">{printCount(t, language, pages, cards.length)}</span>
          <span className="tb-size">
            <span className="size-icon" title={t("print.sheetSize")} aria-hidden>
              <Icon of={ZoomIn} size={14} />
            </span>
            <input
              className="deck-size"
              type="range"
              min={SHEET_SCALE.min}
              max={SHEET_SCALE.max}
              step={SHEET_SCALE.step}
              value={scale}
              aria-label={t("print.sheetSize")}
              title={t("print.sheetSizeHint")}
              onChange={(e) => setScale(Number(e.target.value))}
            />
          </span>
        </ToolbarOverflow>
        <ExportBar project={project} profile={profile} target={target} problems={problems} />
      </div>
      <div className="print-body">
        <PrintTargetList
          project={project}
          options={targetOptions(project, t("print.wholeProject"))}
          value={targetValue(target)}
          onChoose={choose}
        />
        <div
          className="deck-scroll sheet-scroll"
          style={
            {
              "--paper-ratio": paper ? paper.width / paper.height : 1,
              "--sheet-scale": scale / 100,
            } as CSSProperties
          }
        >
          {unfit > 0 && <p className="note-warn">{t("print.unfit", { n: unfit })}</p>}
          {pages.length === 0 ? (
            <p className="muted deck-empty">{t("print.empty")}</p>
          ) : (
            <ul className="sheet-grid">
              {pages.map((page, i) => (
                <SheetPreview
                  key={i}
                  page={page}
                  index={i}
                  cards={cards}
                  base={base}
                  cropMarks={profile.cropMarks}
                  cutLines={cutLines}
                  onOpen={setViewing}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
      {viewing !== null && pages[viewing] && (
        <SheetViewer
          pages={pages}
          index={viewing}
          cards={cards}
          base={base}
          cropMarks={profile.cropMarks}
          cutLines={cutLines}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
      <Slot name="properties">
        <PrintSettings project={project} profile={profile} />
      </Slot>
    </div>
  );
}

/** A print profile in its own tab: its settings and the sheets it lays out. */
export function PrintProfilePage() {
  const { projectId = "", profileId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const profile = project.printProfiles.find((x) => x.id === profileId);
  if (!profile) {
    return (
      <div className="page">
        <p>{t("print.notFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <PrintProfileView project={project} profile={profile} />;
}
