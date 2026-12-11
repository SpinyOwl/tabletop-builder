import type { Project } from "@ttb/core";
import { Layers } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { TemplatePreview } from "../ui/TemplatePreview";
import type { TargetOption } from "./exportTargets";

const GROUPS = ["deck", "template", "project"] as const;

interface Props {
  project: Project;
  options: readonly TargetOption[];
  value: string;
  onChoose(value: string): void;
}

/** What to print, as a list down the side of the print tab: decks, single templates, the whole project. */
export function PrintTargetList({ project, options, value, onChoose }: Props) {
  const { t } = useI18n();
  return (
    <nav className="print-targets" aria-label={t("print.target")}>
      {GROUPS.map((group) => {
        const items = options.filter((o) => o.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group} aria-label={t(`print.group.${group}`)}>
            {group !== "project" && <h3 className="label">{t(`print.group.${group}`)}</h3>}
            <ul>
              {items.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    aria-current={option.value === value ? "true" : undefined}
                    onClick={() => onChoose(option.value)}
                  >
                    <span className="print-target-thumb" aria-hidden>
                      {option.template ? (
                        <TemplatePreview
                          project={project}
                          template={option.template}
                          idPrefix={`pt-${option.value}`}
                        />
                      ) : (
                        <Icon of={Layers} size={16} />
                      )}
                    </span>
                    <span className="print-target-name">{option.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
