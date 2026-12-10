import type { HtmlBlockIssue } from "@ttb/render-html";
import type { MessageKey } from "../i18n/messages";
import { useI18n } from "../i18n/useI18n";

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

/** What is wrong with an html block now: removed tags, missing files, overflow. */
export function HtmlIssueList({ issues }: { issues: HtmlBlockIssue[] }) {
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
