import type { HtmlBlockIssue } from "@ttb/render-html";
import type { MessageKey } from "../i18n/messages";

/** The message of each kind of issue; its detail follows it. */
export const ISSUE_TEXT: Record<HtmlBlockIssue["issue"]["kind"], MessageKey> = {
  droppedTag: "code.issue.droppedTag",
  droppedAttribute: "code.issue.droppedAttribute",
  externalResource: "code.issue.externalResource",
  missingStylesheet: "code.issue.missingStylesheet",
  missingAsset: "code.issue.missingAsset",
  missingMarkup: "code.issue.missingMarkup",
  overflow: "code.issue.overflow",
  engineError: "code.issue.engineError",
};
