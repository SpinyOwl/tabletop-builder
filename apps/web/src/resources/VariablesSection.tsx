import { useStore } from "zustand";
import { Braces, Trash2 } from "lucide-react";
import type { Project, Variable } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { Icon } from "../ui/Icon";
import { LocaleInputs } from "./LocaleInputs";
import { NewNameForm } from "./NewNameForm";
import { ResourceEmpty, ResourceTabLayout } from "./ResourceTabLayout";
import {
  inputLocales,
  isNewVariableName,
  VARIABLE_TYPES,
  withInput,
  withType,
} from "./variableValue";

type SetVariable = (name: string, variable: Variable) => void;

/** Project-wide values used in text as {{name}} or {{project.name}}. */
export function VariablesSection({ project }: { project: Project }) {
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const { t } = useI18n();
  const setVariable: SetVariable = (name, v) => update((d) => void (d.variables[name] = v));
  const remove = (name: string) => update((d) => void Reflect.deleteProperty(d.variables, name));
  const entries = Object.entries(project.variables);
  return (
    <ResourceTabLayout
      title={t("res.variables")}
      hint={t("res.variablesHint")}
      count={entries.length}
      tools={
        <NewNameForm
          label={t("res.newVariable")}
          placeholder="gameName"
          submitLabel={t("res.addVariable")}
          accepts={(name) => isNewVariableName(project, name)}
          onAdd={(name) => setVariable(name, { type: "text", value: "" })}
        />
      }
    >
      {entries.length === 0 && <ResourceEmpty icon={Braces} text={t("res.noVariables")} />}
      <ul className="res-list">
        {entries.map(([name, v]) => (
          <li key={name} className="res-row">
            <code>{`{{${name}}}`}</code>
            <select
              aria-label={`${t("res.type")} ${name}`}
              value={v.type}
              onChange={(e) =>
                setVariable(name, withType(v, e.target.value as Variable["type"], project))
              }
            >
              {VARIABLE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`vartype.${type}`)}
                </option>
              ))}
            </select>
            <LocaleInputs
              label={name}
              locales={inputLocales(v, project)}
              value={v.value}
              type={v.type === "color" ? "color" : "text"}
              onChange={(locale, raw) => setVariable(name, withInput(v, raw, locale, project))}
            />
            <button
              type="button"
              className="icon-btn"
              title={t("common.delete")}
              aria-label={t("common.delete")}
              onClick={() => remove(name)}
            >
              <Icon of={Trash2} size={14} />
            </button>
          </li>
        ))}
      </ul>
    </ResourceTabLayout>
  );
}
