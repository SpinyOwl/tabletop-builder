import { parseCsv, sheetRecords } from "@ttb/core";
import type { Platform } from "@ttb/platform";

/** One sheet of a picked file: a CSV has one, an XLSX workbook one per sheet. */
export interface SheetRecords {
  name: string;
  records: string[][];
}

export interface TableFile {
  name: string;
  kind: "csv" | "xlsx";
  sheets: SheetRecords[];
}

export const TABLE_FILE_TYPES = [
  ".csv",
  "text/csv",
  ".xlsx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

const isXlsx = (name: string) => /\.xlsx$/i.test(name);

/** Reads every sheet of a workbook; the reader loads only when an XLSX file is opened. */
async function readXlsx(data: Uint8Array): Promise<SheetRecords[]> {
  const { default: readXlsxFile } = await import("read-excel-file/browser");
  const sheets = await readXlsxFile(data);
  return sheets.map((s) => ({ name: s.sheet, records: sheetRecords(s.data) }));
}

/** Asks for a CSV or XLSX file and reads it into records; undefined when cancelled. */
export async function pickTableFile(platform: Platform): Promise<TableFile | undefined> {
  const [file] = await platform.files.pick({ accept: TABLE_FILE_TYPES });
  if (!file) return undefined;
  if (isXlsx(file.name))
    return { name: file.name, kind: "xlsx", sheets: await readXlsx(file.data) };
  const records = parseCsv(new TextDecoder().decode(file.data));
  return { name: file.name, kind: "csv", sheets: [{ name: file.name, records }] };
}

/** File name without its .csv or .xlsx extension. */
export const tableName = (fileName: string) => fileName.replace(/\.(csv|xlsx)$/i, "");
