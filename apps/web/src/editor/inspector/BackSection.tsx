import { useNavigate } from "react-router";
import { useStore } from "zustand";
import {
  addMatchingBack,
  backCandidates,
  findComponent,
  isFoldingLayout,
  resolveComponent,
  sharedBackMismatch,
  type BackGroup,
  type BackMismatch,
  type Component,
  type Project,
} from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { ensureSide, getComponent } from "../commands";
import { Section, SelectField, type SelectOption } from "../fields";

const NONE = "";
const OWN = "\u0000own";

const GROUP_KEY = {
  backs: "back.groupBacks",
  faces: "back.groupFaces",
  unfit: "back.groupUnfit",
} as const satisfies Record<BackGroup, string>;

type Reason = BackMismatch | "missing";

/** The chosen shared back when the picker does not list it (another kind, or deleted). */
function unlistedChoice(
  project: Project,
  component: Component,
  listed: readonly SelectOption<string>[],
): Reason | undefined {
  const id = component.sharedBack;
  if (!id || listed.some((o) => o.value === id)) return undefined;
  return findComponent(project, id) ? sharedBackMismatch(project, component) : "missing";
}

function useBackOptions(project: Project, component: Component) {
  const { t } = useI18n();
  const reasonText = (r: Reason) => t(`back.reason.${r}`);
  const listed: SelectOption<string>[] = backCandidates(project, component).map((c) => ({
    value: c.component.id,
    label: c.mismatch
      ? t("back.option", { name: c.component.name, reason: reasonText(c.mismatch) })
      : c.component.name,
    group: t(GROUP_KEY[c.group]),
    disabled: c.group === "unfit" && c.component.id !== component.sharedBack,
  }));
  const unlisted = unlistedChoice(project, component, listed);
  const current = component.sharedBack;
  const extra: SelectOption<string>[] =
    current && unlisted
      ? [
          {
            value: current,
            label: findComponent(project, current)?.name ?? t("back.missing"),
            group: t(GROUP_KEY.unfit),
          },
        ]
      : [];
  const mismatch = current ? (unlisted ?? sharedBackMismatch(project, component)) : undefined;
  const options: SelectOption<string>[] = [
    { value: NONE, label: t("back.none") },
    { value: OWN, label: t("back.own") },
    ...listed,
    ...extra,
  ];
  return { options, warning: mismatch && t("back.unfit", { reason: reasonText(mismatch) }) };
}

/** Applies a picker choice: no back, an own drawn back, or a shared back component. */
function chooseBack(c: Component, choice: string): void {
  delete c.sharedBack;
  if (choice === OWN) {
    ensureSide(c, "back");
    return;
  }
  delete c.back;
  if (choice !== NONE) c.sharedBack = choice;
}

/**
 * The component's back: none, its own drawn side, or a shared back — another
 * component of the same kind, size and outline. A folding layout takes none.
 */
export function BackSection({ component }: { component: Component }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project!);
  const shown = resolveComponent(project, component);
  const { options, warning } = useBackOptions(project, {
    ...component,
    sharedBack: shown.sharedBack,
  });
  if (isFoldingLayout(shown)) {
    return (
      <Section title={t("back.title")}>
        <p className="i-hint">{t("back.folding")}</p>
      </Section>
    );
  }
  const value = shown.sharedBack ?? (shown.back ? OWN : NONE);
  const choose = (choice: string) =>
    store.getState().update((d) => chooseBack(getComponent(d, component.id)!, choice));
  const linked = shown.sharedBack && findComponent(project, shown.sharedBack);
  const open = (id: string) => void navigate(`/p/${project.id}/c/${id}`);
  const create = () => {
    let id = "";
    store.getState().update((d) => {
      id = addMatchingBack(d, component.id, t("back.newName", { name: component.name }))?.id ?? "";
    });
    if (id) open(id);
  };
  return (
    <Section title={t("back.title")}>
      <SelectField label={t("back.choice")} value={value} options={options} onChange={choose} />
      {warning && <p className="note-warn">{warning}</p>}
      <div className="f-actions">
        {linked && (
          <button type="button" className="btn small" onClick={() => open(linked.id)}>
            {t("back.open")}
          </button>
        )}
        <button type="button" className="btn small" onClick={create}>
          {t("back.create")}
        </button>
      </div>
      <p className="i-hint">{t("back.hint")}</p>
    </Section>
  );
}
