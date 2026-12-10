import { useMemo } from "react";
import type { FieldEntry } from "@ttb/core";
import type { HtmlBlockIssue } from "@ttb/render-html";
import { ISSUE_TEXT } from "../html/issueText";
import { useI18n } from "../i18n/useI18n";
import { issueRange, unknownFields, type CodeMarker } from "./codeMarkers";

/**
 * The markup's problems as editor markers: what the preview's drawing found
 * (removed tags, missing files, overflow) and {{…}} that name nothing.
 */
export function useCodeMarkers(
  html: string,
  issues: readonly HtmlBlockIssue[],
  catalog: readonly FieldEntry[],
): CodeMarker[] {
  const { t } = useI18n();
  return useMemo(() => {
    const drawn = issues.flatMap(({ issue }) => {
      const range = issueRange(html, issue);
      const message = `${t(ISSUE_TEXT[issue.kind])} ${issue.detail}`.trim();
      return range ? [{ ...range, message }] : [];
    });
    const fields = unknownFields(html, catalog).map(({ name, ...range }) => ({
      ...range,
      message: `${t("code.issue.unknownField")} ${name}`,
    }));
    return [...drawn, ...fields];
  }, [html, issues, catalog, t]);
}
