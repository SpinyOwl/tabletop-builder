import { useMemo } from "react";
import { shapeIssues, type Template } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { shapeIssueText } from "../../workbench/shapeProblems";
import { Section } from "../fields";

/** The outline's problems right next to the tools that fix them. */
export function ShapeChecks({ template }: { template: Template }) {
  const { t } = useI18n();
  const issues = useMemo(() => shapeIssues(template), [template]);
  return (
    <Section title={t("shape.checks")}>
      {issues.length === 0 ? (
        <p className="hint">{t("shape.checksOk")}</p>
      ) : (
        <ul className="shape-issues" aria-label={t("shape.checks")}>
          {issues.map((issue, i) => (
            <li key={i}>{shapeIssueText(template, issue, t)}</li>
          ))}
        </ul>
      )}
    </Section>
  );
}
