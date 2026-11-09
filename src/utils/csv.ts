/*
  Tiny client-side CSV export helper. Used by the per-element export icons to turn
  a component's own typed data array into a downloaded .csv, with no backend.

  Values are RFC 4180 escaped: any field containing a comma, quote, or newline is
  wrapped in double quotes and its inner quotes are doubled. Null and undefined
  render as an empty cell. The download is triggered with a Blob and a temporary
  object URL, which is revoked immediately after the click so nothing leaks.
*/

export type CsvCell = string | number | null | undefined;

function escapeCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/*
  Build a CSV string and start a download. headers is the column row; rows is the
  body, each an array aligned to the headers. filename should end in .csv.
*/
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: CsvCell[][],
): void {
  // Guard against any non-browser call; the export icons only fire on click.
  if (typeof document === "undefined") return;

  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(","));
  const content = lines.join("\r\n");

  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
