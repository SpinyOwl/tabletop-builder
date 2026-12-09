import { useMemo } from "react";
import type { Component, Project } from "@ttb/core";
import { renderComponentSvg } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useRenderContext } from "../editor/useRenderContext";

interface Props {
  project: Project;
  component: Component;
  /** Unique per preview on a page, so SVG ids do not clash. */
  idPrefix: string;
}

/** Face of a component without bleed, for thumbnails. */
export function ComponentPreview({ project, component, idPrefix }: Props) {
  const ctx = useRenderContext(project, idPrefix);
  const svg = useMemo(
    () => renderComponentSvg(component, "face", ctx, { bleed: false }),
    [component, ctx],
  );
  return toReact(svg);
}
