import { useNavigate } from "react-router";
import { useStore } from "zustand";
import {
  addStarterDeck,
  createComponent,
  ensureTranslationTable,
  findComponentPreset,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import type { ComponentChoice } from "./NewComponentDialog";

/** Adds decks, components and the translation table; a new component or table opens in its tab. */
export function useAddResources(projectId: string) {
  const update = useStore(useProjectStore(), (s) => s.update);
  const navigate = useNavigate();
  const { t } = useI18n();

  const addDeck = () =>
    update((d) => void addStarterDeck(d, `${t("preset.deck")} ${d.decks.length + 1}`));

  const addComponent = (choice: ComponentChoice) => {
    const component =
      "preset" in choice
        ? findComponentPreset(choice.preset)!.build()
        : createComponent(choice.blank, { name: t(`kind.${choice.blank}`) });
    update((d) => void d.components.push(component));
    void navigate(`/p/${projectId}/c/${component.id}`);
  };

  /** Opens the {{t:key}} table, creating it first if the project has none. */
  const addTranslations = () => {
    let id = "";
    update((d) => void (id = ensureTranslationTable(d, t("table.translationsName")).id));
    void navigate(`/p/${projectId}/t/${id}`);
  };

  return { addDeck, addComponent, addTranslations };
}
