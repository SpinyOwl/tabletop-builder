import { useState } from "react";
import { applyCsvImport, idsByPosition, planCsvImport, type Project, type Table } from "@ttb/core";
import { fetchSheetCsv, SheetError, type SheetProblem } from "./sheetFetch";
import { useTableUpdate } from "./useTableUpdate";

/**
 * Links a table to a Google Sheet and pulls it again on demand. The sheet
 * replaces the rows; rows without #id keep their ids by position.
 */
export function useSheetSource(project: Project, table: Table) {
  const edit = useTableUpdate(table.id);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<SheetProblem | null>(null);

  const pull = async (link: string): Promise<boolean> => {
    setBusy(true);
    setProblem(null);
    try {
      const text = await fetchSheetCsv(link);
      edit((tb) => {
        const plan = planCsvImport(tb, text, project, "replace", idsByPosition(tb));
        applyCsvImport(tb, plan, {
          kind: "gsheet",
          url: link,
          refreshedAt: new Date().toISOString(),
        });
      });
      return true;
    } catch (error) {
      if (!(error instanceof SheetError)) throw error;
      setProblem(error.problem);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const linked = table.source.kind === "gsheet" ? table.source : undefined;
  return {
    linked,
    busy,
    problem,
    link: pull,
    refresh: () => (linked ? pull(linked.url) : Promise.resolve(false)),
  };
}
