import type { ReactNode } from "react";
import { ScreenTourButton } from "../app/tour/ScreenTourButton";
import { useI18n } from "../i18n/useI18n";

interface Props {
  explorerOpen: boolean;
  filesOpen: boolean;
  problemsOpen: boolean;
  hasProblems: boolean;
  onExplorer(): void;
  onFiles(): void;
  onSearch(): void;
  onProblems(): void;
}

/** 18px line icons drawn in the current text colour. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden fill="none" stroke="currentColor">
      {children}
    </svg>
  );
}

/** Narrow strip on the left that shows or hides the workbench's views. */
export function ViewBar(props: Props) {
  const { t } = useI18n();
  return (
    <nav className="wb-viewbar" aria-label={t("viewbar.label")}>
      <button
        type="button"
        aria-pressed={props.explorerOpen}
        title={t("workbench.explorer")}
        aria-label={t("workbench.explorer")}
        onClick={props.onExplorer}
      >
        <Icon>
          <path d="M3 3.5h4M5 3.5v11M5 8.5h4M5 14.5h4" strokeWidth="1.5" />
          <rect x="10" y="6.5" width="5" height="4" rx="1" strokeWidth="1.5" />
          <rect x="10" y="12.5" width="5" height="4" rx="1" strokeWidth="1.5" />
        </Icon>
      </button>
      <button
        type="button"
        aria-pressed={props.filesOpen}
        title={t("files.title")}
        aria-label={t("files.title")}
        onClick={props.onFiles}
      >
        <Icon>
          <path d="M2.5 4.5v9.5h13V6.5H8.5L7 4.5z" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M5.5 9.5h7M5.5 11.5h4" strokeWidth="1.5" strokeLinecap="round" />
        </Icon>
      </button>
      <button
        type="button"
        title={`${t("palette.title")} (Ctrl+K)`}
        aria-label={t("palette.title")}
        onClick={props.onSearch}
      >
        <Icon>
          <circle cx="7.5" cy="7.5" r="4.5" strokeWidth="1.5" />
          <path d="M11 11l4.5 4.5" strokeWidth="1.5" strokeLinecap="round" />
        </Icon>
      </button>
      <button
        type="button"
        aria-pressed={props.problemsOpen}
        title={t("problems.title")}
        aria-label={t("problems.title")}
        className={props.hasProblems ? "has-problems" : undefined}
        onClick={props.onProblems}
      >
        <Icon>
          <path d="M9 2.5l7 12.5H2z" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 7v3.5M9 12.5v.5" strokeWidth="1.5" strokeLinecap="round" />
        </Icon>
      </button>
      <ScreenTourButton />
    </nav>
  );
}
