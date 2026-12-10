import { sheetCsvUrl } from "@ttb/core";

export type SheetProblem = "badLink" | "network" | "notPublished";

export class SheetError extends Error {
  constructor(readonly problem: SheetProblem) {
    super(problem);
    this.name = "SheetError";
  }
}

/** Downloads a Google Sheet as CSV; a sign-in page instead of CSV means it isn't public. */
export async function fetchSheetCsv(link: string): Promise<string> {
  const url = sheetCsvUrl(link);
  if (!url) throw new SheetError("badLink");
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new SheetError("network");
  }
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || type.includes("text/html")) throw new SheetError("notPublished");
  return response.text();
}
