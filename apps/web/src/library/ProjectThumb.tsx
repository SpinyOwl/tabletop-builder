import { useEffect, useState } from "react";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";
import { ComponentPreview } from "../ui/ComponentPreview";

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
      {project?.components[0] && (
        <ComponentPreview
          project={project}
          component={project.components[0]}
          idPrefix={`t${project.id}_`}
        />
      )}
    </div>
  );
}
