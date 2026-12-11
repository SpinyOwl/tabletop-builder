import { useNavigate } from "react-router";
import { useStore } from "zustand";
import {
  addDeckFrom,
  addEmptyTable,
  addHtmlCard,
  buildBoard,
  localizeTemplate,
  addTextResource,
  createPrintProfile,
  createTemplate,
  findTemplatePreset,
  nextNumberedName,
  tableFromCsv,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { pickTableFile, tableName } from "../table/tableFile";
import type { DeckChoice } from "./NewDeckDialog";
import type { TemplateChoice } from "./NewTemplateDialog";

/** Adds decks, templates, HTML cards, markups, styles, tables (empty or from CSV or XLSX) and print profiles; a new one opens in its tab. */
export function useAddResources(projectId: string) {
  const update = useStore(useProjectStore(), (s) => s.update);
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const platform = usePlatform();

  /** Adds a deck over the chosen template and table (new sample ones when not chosen) and opens it. */
  const addDeck = ({ name, sources }: DeckChoice) => {
    let id = "";
    update((d) => void (id = addDeckFrom(d, name, sources, locale).id));
    void navigate(`/p/${projectId}/d/${id}`);
  };

  const addTemplate = (choice: TemplateChoice) => {
    const template =
      "preset" in choice
        ? localizeTemplate(findTemplatePreset(choice.preset)!.build(), locale)
        : "board" in choice
          ? localizeTemplate(buildBoard(choice.board), locale)
          : createTemplate(choice.blank, { name: t(`kind.${choice.blank}`), ...choice.init });
    update((d) => void d.templates.push(template));
    void navigate(`/p/${projectId}/c/${template.id}`);
  };

  /** Adds a table with one name column and no rows, and opens it. */
  const addTable = () => {
    let id = "";
    update((d) => void (id = addEmptyTable(d, t("tree.newTable"), locale).id));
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

  /** Adds an A4 print profile, named apart from the others, and opens it. */
  const addPrintProfile = () => {
    let id = "";
    update((d) => {
      const taken = new Set(d.printProfiles.map((p) => p.name));
      const profile = createPrintProfile();
      if (taken.has(profile.name)) profile.name = nextNumberedName(profile.name, taken);
      d.printProfiles.push(profile);
      id = profile.id;
    });
    void navigate(`/p/${projectId}/p/${id}`);
  };

  return { addDeck, addTemplate, addTable, addCsvTable, addHtml, addCode, addPrintProfile };
}
