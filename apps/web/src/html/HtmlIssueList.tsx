import type { HtmlBlockIssue } from "@ttb/render-html";
import { ISSUE_TEXT } from "./issueText";
import { useI18n } from "../i18n/useI18n";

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
