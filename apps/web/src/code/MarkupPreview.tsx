import { useMemo } from "react";
import {
  markupUsers,
  resolveComponent,
  walk,
  type Component,
  type Markup,
  type Project,
} from "@ttb/core";
import type { HtmlBlockIssue } from "@ttb/render-html";
import { h, renderComponentSvg, type SvgEl } from "@ttb/render-svg";
import { PreviewRowChip } from "../editor/preview/PreviewRowChip";
import { usePreviewCard } from "../editor/preview/usePreviewCard";
import { toReact } from "../editor/toReact";
import { useRenderContext } from "../editor/useRenderContext";
import { useHtmlBlocks } from "../html/useHtmlBlocks";
import { useI18n } from "../i18n/useI18n";
import type { MessageKey } from "../i18n/messages";

const ISSUE_TEXT: Record<HtmlBlockIssue["issue"]["kind"], MessageKey> = {
  droppedTag: "code.issue.droppedTag",
  droppedAttribute: "code.issue.droppedAttribute",
  externalResource: "code.issue.externalResource",
  missingStylesheet: "code.issue.missingStylesheet",
  missingAsset: "code.issue.missingAsset",
  missingMarkup: "code.issue.missingMarkup",
  overflow: "code.issue.overflow",
  engineError: "code.issue.engineError",
};

/** Trim and safe-area lines over a rendered side (viewBox in mm, origin at the trim). */
function withGuides(svg: SvgEl, c: Component): SvgEl {
  const line = (cls: string, inset: number) =>
    h("rect", {
      class: cls,
      x: inset,
      y: inset,
      width: c.width - 2 * inset,
      height: c.height - 2 * inset,
      fill: "none",
      "vector-effect": "non-scaling-stroke",
    });
  const guides = h(
    "g",
    { "aria-hidden": "true" },
    line("guide-trim", 0),
    line("guide-safe", c.safe),
  );
  return { ...svg, children: [...svg.children, guides] };
}

function htmlNodeIds(component: Component, markupId: string): string[] {
  const ids: string[] = [];
  walk(component.face, (n) => {
    if (n.type === "html" && n.markup === markupId) ids.push(n.id);
  });
  return ids;
}

function IssueList({ issues }: { issues: HtmlBlockIssue[] }) {
  const { t } = useI18n();
  if (!issues.length) return null;
  return (
    <ul className="markup-issues" aria-label={t("code.problems")}>
      {issues.map(({ issue }) => (
        <li key={`${issue.kind}|${issue.detail}`}>
          {t(ISSUE_TEXT[issue.kind])}
          {issue.detail && <code>{issue.detail}</code>}
        </li>
      ))}
    </ul>
  );
}

function CardPreview({ project, component, markup }: PreviewProps & { component: Component }) {
  const { t } = useI18n();
  const preview = usePreviewCard(project, component, useRenderContext(project, "mp"));
  const { live } = useHtmlBlocks(project);
  const resolved = useMemo(() => resolveComponent(project, component), [project, component]);
  const svg = useMemo(
    () => withGuides(renderComponentSvg(resolved, "face", preview.renderCtx), resolved),
    [resolved, preview.renderCtx],
  );
  const issues = live
    ? htmlNodeIds(resolved, markup.id).flatMap((id) => live.currentIssues(id))
    : [];
  return (
    <section className="markup-preview" aria-label={t("code.preview")}>
      <header className="markup-preview-bar">
        <span className="muted">{component.name}</span>
        <PreviewRowChip project={project} preview={preview} />
      </header>
      <div className="markup-preview-card">{toReact(svg)}</div>
      <IssueList issues={issues} />
    </section>
  );
}

interface PreviewProps {
  project: Project;
  markup: Markup;
}

/** The first card drawn by the markup, filled from a deck row, as print draws it. */
export function MarkupPreview({ project, markup }: PreviewProps) {
  const { t } = useI18n();
  const user = markupUsers(project, markup.id)[0];
  const component = project.components.find((c) => c.id === user?.id);
  if (!component) {
    return (
      <section className="markup-preview" aria-label={t("code.preview")}>
        <p className="muted">{t("code.unused")}</p>
      </section>
    );
  }
  return <CardPreview project={project} component={component} markup={markup} />;
}
