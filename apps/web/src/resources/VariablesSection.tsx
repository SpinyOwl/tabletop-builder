import { useStore } from "zustand";
import type { Project, Variable } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { LocaleInputs } from "./LocaleInputs";
import { NewNameForm } from "./NewNameForm";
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
  return (
    <section className="panel">
      <h2>{t("res.variables")}</h2>
      <p className="muted small">{t("res.variablesHint")}</p>
      <ul className="res-list">
        {Object.entries(project.variables).map(([name, v]) => (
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
            <button type="button" className="btn small danger" onClick={() => remove(name)}>
              {t("common.delete")}
            </button>
          </li>
        ))}
      </ul>
      <NewNameForm
        label={t("res.newVariable")}
        placeholder="gameName"
        submitLabel={t("res.addVariable")}
        accepts={(name) => isNewVariableName(project, name)}
        onAdd={(name) => setVariable(name, { type: "text", value: "" })}
      />
    </section>
  );
}
