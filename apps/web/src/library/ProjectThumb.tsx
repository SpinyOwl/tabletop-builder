import { useEffect, useState } from "react";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";
import { TemplatePreview } from "../ui/TemplatePreview";

/** Face of the project's first template, drawn on the cutting mat. */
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
      {project?.templates[0] && (
        <TemplatePreview
          project={project}
          template={project.templates[0]}
          idPrefix={`t${project.id}_`}
        />
      )}
    </div>
  );
}
