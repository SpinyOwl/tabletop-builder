import { useMemo } from "react";
import { resolveComponent, type Component, type Project } from "@ttb/core";
import { renderComponentSvg } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useRenderContext } from "../editor/useRenderContext";

interface Props {
  project: Project;
  component: Component;
  /** Unique per preview on a page, so SVG ids do not clash. */
  idPrefix: string;
}

/** Face of a component (a variant over its base) without bleed, for thumbnails. */
export function ComponentPreview({ project, component, idPrefix }: Props) {
  const ctx = useRenderContext(project, idPrefix);
  const svg = useMemo(
    () => renderComponentSvg(resolveComponent(project, component), "face", ctx, { bleed: false }),
    [project, component, ctx],
  );
  return toReact(svg);
}
