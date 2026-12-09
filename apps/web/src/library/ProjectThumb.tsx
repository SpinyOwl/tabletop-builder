import { useEffect, useMemo, useState } from "react";
import type { Project } from "@ttb/core";
import { renderComponentSvg } from "@ttb/render-svg";
import { usePlatform } from "../platform/context";
import { toReact } from "../editor/toReact";
import { useRenderContext } from "../editor/useRenderContext";

/** Face of the project's first component, drawn on the cutting mat. */
export function ProjectThumb({ id }: { id: string }) {
  const platform = usePlatform();
  const [project, setProject] = useState<Project | null>(null);
  useEffect(() => {
    let live = true;
    void platform.projects.load(id).then((p) => live && setProject(p ?? null));
    return () => {
      live = false;
    };
  }, [platform, id]);
  return (
    <div className="thumb" aria-hidden>
      {project?.components[0] && <ThumbSvg project={project} />}
    </div>
  );
}

function ThumbSvg({ project }: { project: Project }) {
  const ctx = useRenderContext(project, `t${project.id}_`);
  const component = project.components[0]!;
  const svg = useMemo(
    () => renderComponentSvg(component, "face", ctx, { bleed: false }),
    [component, ctx],
  );
  return toReact(svg);
}
