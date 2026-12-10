import { useNavigate } from "react-router";
import { useStore } from "zustand";
import {
  addStarterDeck,
  createComponent,
  ensureTranslationTable,
  findComponentPreset,
  tableFromCsv,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import type { ComponentChoice } from "./NewComponentDialog";

/** Adds decks, components and tables (translations, from CSV); a new component or table opens in its tab. */
export function useAddResources(projectId: string) {
  const update = useStore(useProjectStore(), (s) => s.update);
  const navigate = useNavigate();
  const { t } = useI18n();
  const platform = usePlatform();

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

  /** Picks a CSV file and opens it as a new table. */
  const addCsvTable = async () => {
    const [file] = await platform.files.pick({ accept: [".csv", "text/csv"] });
    if (!file) return;
    const text = new TextDecoder().decode(file.data);
    const name = file.name.replace(/\.csv$/i, "");
    let id = "";
    update((d) => {
      const table = tableFromCsv(name, file.name, text, d, new Date().toISOString());
      d.tables.push(table);
      id = table.id;
    });
    void navigate(`/p/${projectId}/t/${id}`);
  };

  return { addDeck, addComponent, addTranslations, addCsvTable };
}
