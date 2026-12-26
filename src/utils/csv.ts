/** One CSV cell that Excel reads as text, not as a formula or a shortened number. */
export function csvCell(value: string | number): string {
  const text = String(value);
  // Register numbers have 13 digits, which Excel would otherwise show as 2.11E+12.
  if (typeof value === 'string' && /^\d{8,}$/.test(text)) return `="${text}"`;
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  // The leading mark tells Excel the file is UTF-8, so Tamil names stay readable.
  const body = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
