import { useEffect, useMemo, type MouseEvent } from "react";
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
import { HtmlIssueList } from "../html/HtmlIssueList";
import { useHtmlBlocks } from "../html/useHtmlBlocks";
import { useI18n } from "../i18n/useI18n";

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

/** The html node under a click and the click in its own coordinates (mm from its corner). */
function clickedNode(e: MouseEvent) {
  const group = (e.target as Element).closest<SVGGraphicsElement>("[data-node-id]");
  const toNode = group?.getScreenCTM()?.inverse();
  if (!group || !toNode) return undefined;
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(toNode);
  return { id: group.dataset.nodeId!, point: { x, y } };
}

/** Tells the page the drawing's issues when they change, and that there are none once gone. */
function useReportIssues(issues: HtmlBlockIssue[], onIssues: PreviewProps["onIssues"]) {
  const key = JSON.stringify(issues);
  useEffect(() => {
    onIssues(JSON.parse(key) as HtmlBlockIssue[]);
  }, [key, onIssues]);
  useEffect(() => () => onIssues([]), [onIssues]);
}

function CardPreview(props: PreviewProps & { component: Component }) {
  const { project, component, markup, onLocate, onIssues } = props;
  const { t } = useI18n();
  const preview = usePreviewCard(project, component, useRenderContext(project, "mp"));
  const { live } = useHtmlBlocks(project);
  const resolved = useMemo(() => resolveComponent(project, component), [project, component]);
  const svg = useMemo(
    () => withGuides(renderComponentSvg(resolved, "face", preview.renderCtx), resolved),
    [resolved, preview.renderCtx],
  );
  const nodeIds = htmlNodeIds(resolved, markup.id);
  const issues = live ? nodeIds.flatMap((id) => live.currentIssues(id)) : [];
  useReportIssues(issues, onIssues);
  const locate = (e: MouseEvent) => {
    const clicked = clickedNode(e);
    if (!live || !clicked || !nodeIds.includes(clicked.id)) return;
    const offset = live.locate(clicked.id, clicked.point);
    if (offset !== undefined) onLocate(offset);
  };
  return (
    <section className="markup-preview" aria-label={t("code.preview")}>
      <header className="markup-preview-bar">
        <span className="muted">{component.name}</span>
        <PreviewRowChip project={project} preview={preview} />
      </header>
      <div className="markup-preview-card" title={t("code.previewJump")} onClick={locate}>
        {toReact(svg)}
      </div>
      <HtmlIssueList issues={issues} />
    </section>
  );
}

interface PreviewProps {
  project: Project;
  markup: Markup;
  /** A click on the drawing found the tag at this offset of the markup source. */
  onLocate(offset: number): void;
  /** The issues the drawing found now, for the editor's markers. */
  onIssues(issues: HtmlBlockIssue[]): void;
}

/**
 * The first card drawn by the markup, filled from a deck row, as print draws
 * it; a click on an element reports where its tag is in the source.
 */
export function MarkupPreview(props: PreviewProps) {
  const { project, markup } = props;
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
  return <CardPreview {...props} component={component} />;
}
