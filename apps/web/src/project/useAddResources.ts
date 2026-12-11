import { useNavigate } from "react-router";
import { useStore } from "zustand";
import {
  addHtmlCard,
  addStarterDeck,
  buildBoard,
  localizeComponent,
  addTextResource,
  createComponent,
  ensureTranslationTable,
  findComponentPreset,
  tableFromCsv,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { pickTableFile, tableName } from "../table/tableFile";
import type { ComponentChoice } from "./NewComponentDialog";

/** Adds decks, components, HTML cards, markups, styles and tables (translations, from CSV or XLSX); a new one opens in its tab. */
export function useAddResources(projectId: string) {
  const update = useStore(useProjectStore(), (s) => s.update);
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const platform = usePlatform();

  const addDeck = () =>
    update((d) => void addStarterDeck(d, `${t("preset.deck")} ${d.decks.length + 1}`, locale));

  const addComponent = (choice: ComponentChoice) => {
    const component =
      "preset" in choice
        ? localizeComponent(findComponentPreset(choice.preset)!.build(), locale)
        : "board" in choice
          ? localizeComponent(buildBoard(choice.board), locale)
          : createComponent(choice.blank, { name: t(`kind.${choice.blank}`), ...choice.init });
    update((d) => void d.components.push(component));
    void navigate(`/p/${projectId}/c/${component.id}`);
  };

  /** Opens the {{t:key}} table, creating it first if the project has none. */
  const addTranslations = () => {
    let id = "";
    update((d) => void (id = ensureTranslationTable(d, t("table.translationsName")).id));
    void navigate(`/p/${projectId}/t/${id}`);
  };

  /** Picks a CSV or XLSX file (first sheet) and opens it as a new table. */
  const addCsvTable = async () => {
    const file = await pickTableFile(platform);
    const records = file?.sheets[0]?.records;
    if (!file || !records) return;
    const at = new Date().toISOString();
    let id = "";
    update((d) => {
      const table = tableFromCsv(tableName(file.name), file, records, d, at);
      d.tables.push(table);
      id = table.id;
    });
    void navigate(`/p/${projectId}/t/${id}`);
  };

  /** Adds a markup and a card drawn by it, and opens the markup. */
  const addHtml = () => {
    let id = "";
    update((d) => void (id = addHtmlCard(d, t("tree.newHtmlCard"), { lang: locale }).markup.id));
    void navigate(`/p/${projectId}/m/${id}`);
  };

  const addCode = (kind: "markup" | "stylesheet") => {
    const name = t(kind === "markup" ? "tree.newMarkup" : "tree.newStylesheet");
    let id = "";
    update((d) => void (id = addTextResource(d, kind, name)));
    void navigate(`/p/${projectId}/${kind === "markup" ? "m" : "s"}/${id}`);
  };

  return { addDeck, addComponent, addTranslations, addCsvTable, addHtml, addCode };
}
