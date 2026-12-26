export class BadRequest extends Error {}

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new BadRequest(message);
}

export function parseClass(body: any) {
  const year = body?.year;
  const section = body?.section;
  check([1, 2, 3].includes(year) && ['A', 'B', 'C'].includes(section), 'bad_class');
  return { year: year as number, section: section as string };
}

/** A real calendar date written as YYYY-MM-DD. */
export function parseDate(value: unknown): string {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value), 'bad_date');
  const date = new Date(`${value}T00:00:00Z`);
  check(!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value), 'bad_date');
  return value;
}
