import { useMemo } from "react";
import { resolveTemplate, type Template, type Project } from "@ttb/core";
import { renderTemplateSvg } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useRenderContext } from "../editor/useRenderContext";

interface Props {
  project: Project;
  template: Template;
  /** Unique per preview on a page, so SVG ids do not clash. */
  idPrefix: string;
}

/** Face of a template (a variant over its base) without bleed, for thumbnails. */
export function TemplatePreview({ project, template, idPrefix }: Props) {
  const ctx = useRenderContext(project, idPrefix);
  const svg = useMemo(
    () => renderTemplateSvg(resolveTemplate(project, template), "face", ctx, { bleed: false }),
    [project, template, ctx],
  );
  return toReact(svg);
}
