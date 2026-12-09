/** RFC 4180 CSV: comma separated, CRLF lines, fields quoted when they need it. */

const NEEDS_QUOTES = /[",\r\n]|^\s|\s$/;

function formatField(value: string): string {
  return NEEDS_QUOTES.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function formatCsv(records: string[][]): string {
  return records.map((r) => r.map(formatField).join(",")).join("\r\n") + "\r\n";
}

/** Parses CSV text into records; accepts LF or CRLF and a leading BOM. */
export function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const endField = () => {
    record.push(field);
    field = "";
  };
  const endRecord = () => {
    endField();
    records.push(record);
    record = [];
  };
  for (; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") endField();
    else if (c === "\n") endRecord();
    else if (c !== "\r") field += c;
  }
  if (field !== "" || record.length > 0) endRecord();
  return records;
}
