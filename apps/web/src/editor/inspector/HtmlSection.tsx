import { useState } from "react";
import { Link } from "react-router";
import { useStore } from "zustand";
import { Plus, X } from "lucide-react";
import type { HtmlNode, Project } from "@ttb/core";
import { HtmlIssueList } from "../../html/HtmlIssueList";
import { useHtmlBlocks } from "../../html/useHtmlBlocks";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { Section, SelectField, TextField } from "../fields";
import type { Setter } from "./types";

const VAR_NAME = /^--[\w-]+$/;

/** CSS variables the block passes to its markup, e.g. --accent: #c0392b. */
function VarFields({ node, set }: { node: HtmlNode; set: Setter }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const setVars = (vars: Record<string, string>) => set("vars", vars);
  const remove = (name: string) =>
    setVars(Object.fromEntries(Object.entries(node.vars).filter(([k]) => k !== name)));
  const name = draft.startsWith("--") ? draft : `--${draft}`;
  const add = () => {
    if (!VAR_NAME.test(name) || name in node.vars) return;
    setVars({ ...node.vars, [name]: "" });
    setDraft("");
  };
  return (
    <>
      {Object.entries(node.vars).map(([key, value]) => (
        <div key={key} className="f-var">
          <TextField
            label={key}
            value={value}
            onChange={(v) => setVars({ ...node.vars, [key]: v })}
          />
          <button
            type="button"
            className="icon-btn"
            title={t("inspector.removeVar", { name: key })}
            aria-label={t("inspector.removeVar", { name: key })}
            onClick={() => remove(key)}
          >
            <Icon of={X} size={12} />
          </button>
        </div>
      ))}
      <form
        className="f-var"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          aria-label={t("inspector.newVar")}
          placeholder="--accent"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          type="submit"
          className="icon-btn"
          title={t("inspector.addVar")}
          aria-label={t("inspector.addVar")}
          disabled={!VAR_NAME.test(name)}
        >
          <Icon of={Plus} size={14} />
        </button>
      </form>
    </>
  );
}

function Problems({ project, node }: { project: Project; node: HtmlNode }) {
  const { live } = useHtmlBlocks(project);
  return <HtmlIssueList issues={live?.currentIssues(node.id) ?? []} />;
}

/** Which markup draws the block, a link to its code and the values it gets. */
export function HtmlSection({ node, set }: { node: HtmlNode; set: Setter }) {
  const { t } = useI18n();
  const project = useStore(useProjectStore(), (s) => s.project);
  if (!project) return null;
  return (
    <Section title={t("node.html")}>
      <SelectField
        label={t("inspector.markup")}
        value={node.markup ?? ""}
        options={[
          { value: "", label: "—" },
          ...project.markups.map((m) => ({ value: m.id, label: m.name })),
        ]}
        onChange={(v) => set("markup", v || undefined)}
      />
      {node.markup && (
        <Link className="btn small" to={`/p/${project.id}/m/${node.markup}`}>
          {t("inspector.openMarkup")}
        </Link>
      )}
      <VarFields node={node} set={set} />
      <Problems project={project} node={node} />
    </Section>
  );
}
