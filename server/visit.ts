/** Visit feedback from passed-out students: anyone may send it, only the vice principal reads it. */
import { BadRequest, check, parseDate } from './check.js';
import type { Db } from './db.js';

const PURPOSES = ['marksheet', 'tc', 'degree', 'other'];
const DEPTS = ['office', 'exam', 'accounts', 'library', 'department', 'principal', 'other'];
const RATINGS = ['good', 'okay', 'bad'] as const;
const RESULTS = ['got', 'again', 'not'];
const PER_HOUR = 100;

function text(value: unknown, min: number, max: number): string {
  check(typeof value === 'string', 'bad_text');
  const clean = value.trim();
  check(clean.length >= min && clean.length <= max, 'bad_text');
  return clean;
}

export async function visitSubmit(db: Db, body: any, now: Date) {
  // A hidden box that people never see; only bots fill it. Look successful, store nothing.
  if (body?.website) return { ok: true };
  const name = text(body?.name, 1, 80);
  const regNo = text(body?.regNo, 0, 20);
  const department = text(body?.department, 1, 60);
  const comment = text(body?.comment, 0, 1000);
  const year = body?.passedYear;
  const thisYear = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(now));
  check(Number.isInteger(year) && year >= 1970 && year <= thisYear, 'bad_year');
  check(PURPOSES.includes(body?.purpose), 'bad_purpose');
  check(RESULTS.includes(body?.result), 'bad_result');
  const stops: any = body?.stops;
  check(
    Array.isArray(stops) && stops.length > 0 &&
      stops.every((s) => DEPTS.includes(s?.dept) && RATINGS.includes(s?.rating)) &&
      new Set(stops.map((s) => s.dept)).size === stops.length,
    'bad_stop'
  );
  const recent = await db.query('SELECT count(*)::int AS n FROM visit_feedback WHERE created_at > $1', [
    new Date(now.getTime() - 3_600_000),
  ]);
  if (recent.rows[0].n >= PER_HOUR) throw new BadRequest('too_many');
  await db.query(
    `INSERT INTO visit_feedback (name, reg_no, passed_year, department, purpose, stops, result, comment, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      name, regNo, year, department, body.purpose,
      JSON.stringify(stops.map((s: any) => ({ dept: s.dept, rating: s.rating }))),
      body.result, comment, now,
    ]
  );
  return { ok: true };
}

export async function visitList(db: Db, body: any) {
  const from = body?.from ? parseDate(body.from) : null;
  const to = body?.to ? parseDate(body.to) : null;
  check(!from || !to || from <= to, 'bad_range');
  const rows = (
    await db.query(
      `SELECT * FROM visit_feedback
       WHERE ($1::date IS NULL OR (created_at AT TIME ZONE 'Asia/Kolkata')::date >= $1)
         AND ($2::date IS NULL OR (created_at AT TIME ZONE 'Asia/Kolkata')::date <= $2)
       ORDER BY created_at DESC, id DESC`,
      [from, to]
    )
  ).rows;
  const stops: Array<{ dept: string; rating: (typeof RATINGS)[number] }> = rows.flatMap((r) => r.stops);
  const scores = DEPTS.map((dept) => {
    const [good, okay, bad] = RATINGS.map((x) => stops.filter((s) => s.dept === dept && s.rating === x).length);
    return { dept, good, okay, bad };
  })
    .filter((s) => s.good + s.okay + s.bad > 0)
    .sort((a, b) => b.bad - a.bad || b.okay - a.okay);
  return {
    total: rows.length,
    notSameDay: rows.filter((r) => r.result !== 'got').length,
    scores,
    replies: rows.map((r) => ({
      id: r.id,
      name: r.name,
      regNo: r.reg_no,
      passedYear: r.passed_year,
      department: r.department,
      purpose: r.purpose,
      stops: r.stops.map((s: any) => ({ dept: s.dept, rating: s.rating })),
      result: r.result,
      comment: r.comment,
      at: r.created_at,
    })),
  };
}
