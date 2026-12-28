export interface CsvMarks {
  reg: string;
  /** Only the cells that have something in them. */
  marks: Partial<Record<'in' | 'mo' | 'un' | 'sem', string>>;
}

const HEADINGS = { in: 'internal', mo: 'model', un: 'unit', sem: 'sem' } as const;

/** Splits one line, keeping commas that are inside quotes. */
function cells(line: string): string[] {
  const out = [''];
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') out[out.length - 1] += line[++i];
    else if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((v) => v.trim());
}

/** Reads a marks file. Null when it has no register number column or no mark column. */
export function parseMarksCsv(text: string): CsvMarks[] | null {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return null;
  const header = cells(lines[0]).map((h) => h.toLowerCase());
  const regAt = header.findIndex((h) => h.startsWith('register'));
  const columns = Object.entries(HEADINGS)
    .map(([key, name]) => [key, header.findIndex((h) => h.startsWith(name))] as const)
    .filter(([, at]) => at >= 0);
  if (regAt < 0 || !columns.length) return null;
  return lines.slice(1).flatMap((line) => {
    const row = cells(line);
    // Excel's text form of a long number is ="123"; the quotes are already gone.
    const reg = (row[regAt] ?? '').replace(/^=/, '').toUpperCase();
    if (!reg) return [];
    const marks = Object.fromEntries(columns.flatMap(([key, at]) => (row[at] ? [[key, row[at]]] : [])));
    return [{ reg, marks }];
  });
}
