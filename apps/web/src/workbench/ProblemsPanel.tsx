import { useNavigate } from "react-router";
import type { Project } from "@ttb/core";
import { TriangleAlert, X } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useProblems } from "./problemText";
import { editorPath } from "./tabs";
import { useTabs } from "./tabsStore";

export function ProblemsPanel({ project, onClose }: { project: Project; onClose(): void }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const problems = useProblems(project);

  const open = (path: string, card: number | undefined) => {
    useTabs.getState().open(path, false);
    void navigate(`/p/${project.id}/${path}${card ? `?card=${card}` : ""}`);
  };

  return (
    <section className="wb-problems" aria-label={t("problems.title")}>
      <header className="wb-problems-head">
        <h2 className="label">{t("problems.title")}</h2>
        <span className="tree-count">{problems.length || ""}</span>
        <button
          type="button"
          className="icon-btn"
          aria-label={t("problems.hide")}
          title={t("problems.hide")}
          onClick={onClose}
        >
          <Icon of={X} />
        </button>
      </header>
      {problems.length === 0 ? (
        <p className="muted wb-problems-empty">{t("problems.none")}</p>
      ) : (
        <ul className="wb-problems-list">
          {problems.map((problem, i) => {
            const path = problem.target && editorPath(problem.target);
            return (
              <li key={i}>
                <Icon of={TriangleAlert} size={14} />
                {path === undefined ? (
                  <span>{problem.text}</span>
                ) : (
                  <button
                    type="button"
                    className="linklike"
                    onClick={() => open(path, problem.card)}
                  >
                    {problem.text}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
