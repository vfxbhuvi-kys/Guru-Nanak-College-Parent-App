/** Teacher actions for whole-class marks, the attendance report, exams and notices. */
import { check, parseClass, parseDate } from './check.js';
import { CATEGORIES } from './dataset.js';
import type { Db } from './db.js';

const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : null);

async function subjectOf(db: Db, year: number, code: unknown) {
  const found = await db.query('SELECT code FROM subjects WHERE code = $1 AND class_year = $2', [code, year]);
  check(found.rows.length === 1, 'bad_subject');
  return code as string;
}

export async function classMarks(db: Db, body: any) {
  const { year, section } = parseClass(body);
  const code = await subjectOf(db, year, body?.code);
  const rows = (
    await db.query(
      `SELECT u.id, u.username, u.roll_no, u.name_en, u.name_ta, m.internal, m.model, m.unit, m.sem
       FROM users u LEFT JOIN marks m ON m.student_id = u.id AND m.subject_code = $3
       WHERE u.role = 'student' AND u.class_year = $1 AND u.section = $2 ORDER BY u.roll_no, u.id`,
      [year, section, code]
    )
  ).rows;
  return {
    students: rows.map((r) => ({
      id: r.id,
      reg: r.username,
      roll: r.roll_no,
      name: { en: r.name_en, ta: r.name_ta },
      in: r.internal,
      mo: r.model,
      un: r.unit,
      sem: r.sem,
    })),
  };
}

export async function saveClassMarks(db: Db, body: any) {
  const { year, section } = parseClass(body);
  const code = await subjectOf(db, year, body?.code);
  const entries: any = body?.entries;
  check(Array.isArray(entries) && entries.length > 0, 'bad_marks');
  const ids: number[] = entries.map((e: any) => e?.studentId);
  check(ids.every(Number.isInteger) && new Set(ids).size === ids.length, 'bad_marks');
  for (const e of entries) {
    for (const { key, max } of CATEGORIES) {
      check(e[key] === null || (Number.isInteger(e[key]) && e[key] >= 0 && e[key] <= max), 'bad_mark');
    }
  }
  const members = await db.query(
    `SELECT id FROM users WHERE role = 'student' AND class_year = $1 AND section = $2 AND id = ANY($3)`,
    [year, section, ids]
  );
  check(members.rows.length === ids.length, 'not_in_class');
  await db.query(
    `INSERT INTO marks (student_id, subject_code, internal, model, unit, sem)
     SELECT e.student_id, $1, e.internal, e.model, e.unit, e.sem
     FROM unnest($2::int[], $3::int[], $4::int[], $5::int[], $6::int[])
       AS e(student_id, internal, model, unit, sem)
     ON CONFLICT (student_id, subject_code) DO UPDATE
     SET internal = excluded.internal, model = excluded.model, unit = excluded.unit, sem = excluded.sem`,
    [code, ids, ...CATEGORIES.map(({ key }) => entries.map((e: any) => e[key]))]
  );
  return { ok: true };
}

/** Periods attended out of periods recorded, for each student of a class. */
export async function report(db: Db, body: any) {
  const { year, section } = parseClass(body);
  const from = body?.from ? parseDate(body.from) : null;
  const to = body?.to ? parseDate(body.to) : null;
  check(!from || !to || from <= to, 'bad_range');
  const rows = (
    await db.query(
      `SELECT u.id, u.username, u.roll_no, u.name_en, u.name_ta,
              count(a.period)::int AS total, count(a.period) FILTER (WHERE a.present)::int AS present
       FROM users u
       LEFT JOIN attendance a ON a.student_id = u.id
         AND ($3::date IS NULL OR a.day >= $3) AND ($4::date IS NULL OR a.day <= $4)
       WHERE u.role = 'student' AND u.class_year = $1 AND u.section = $2
       GROUP BY u.id ORDER BY u.roll_no, u.id`,
      [year, section, from, to]
    )
  ).rows;
  return {
    students: rows.map((r) => ({
      id: r.id,
      reg: r.username,
      roll: r.roll_no,
      name: { en: r.name_en, ta: r.name_ta },
      present: r.present,
      total: r.total,
      pct: percent(r.present, r.total),
    })),
  };
}

function parseYear(body: any): number {
  check([1, 2, 3].includes(body?.year), 'bad_class');
  return body.year;
}

export async function examList(db: Db, body: any, today: string) {
  const rows = (
    await db.query(
      `SELECT e.id, e.session, e.hall, e.subject_code, to_char(e.exam_date, 'YYYY-MM-DD') AS date, s.en, s.ta
       FROM exams e JOIN subjects s ON s.code = e.subject_code
       WHERE e.class_year = $1 AND e.exam_date >= $2 ORDER BY e.exam_date, e.session DESC`,
      [parseYear(body), today]
    )
  ).rows;
  const subjects = (
    await db.query('SELECT code, en, ta FROM subjects WHERE class_year = $1 ORDER BY position', [body.year])
  ).rows;
  return {
    exams: rows.map((r) => ({
      id: r.id, date: r.date, session: r.session, hall: r.hall, code: r.subject_code, en: r.en, ta: r.ta,
    })),
    subjects,
  };
}

/** A short line of text; `min` 0 makes it optional. */
function text(value: unknown, min: number, max: number): string {
  check(typeof value === 'string', 'bad_text');
  const clean = value.trim();
  check(clean.length >= min && clean.length <= max, 'bad_text');
  return clean;
}

export async function examAdd(db: Db, body: any, today: string) {
  const year = parseYear(body);
  const code = await subjectOf(db, year, body?.subject);
  const date = parseDate(body?.date);
  check(date >= today, 'past_date');
  check(body?.session === 'FN' || body?.session === 'AN', 'bad_session');
  const added = await db.query(
    `INSERT INTO exams (class_year, subject_code, exam_date, session, hall) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT DO NOTHING RETURNING id`,
    [year, code, date, body.session, text(body?.hall, 1, 60)]
  );
  check(added.rows.length === 1, 'exam_clash');
  return { ok: true };
}

export async function examDelete(db: Db, body: any) {
  check(Number.isInteger(body?.id), 'bad_exam');
  await db.query('DELETE FROM exams WHERE id = $1', [body.id]);
  return { ok: true };
}

export async function noticeList(db: Db, today: string) {
  const rows = (
    await db.query(
      `SELECT id, kind, to_char(day, 'YYYY-MM-DD') AS date, title, time_text, venue FROM notices
       WHERE day >= $1 ORDER BY day, id`,
      [today]
    )
  ).rows;
  return {
    notices: rows.map((r) => ({
      id: r.id, kind: r.kind, date: r.date, title: r.title, time: r.time_text, venue: r.venue,
    })),
  };
}

export async function noticeAdd(db: Db, body: any, teacherId: number, today: string) {
  check(['holiday', 'exam', 'ptm', 'sports', 'cult'].includes(body?.kind), 'bad_kind');
  const date = parseDate(body?.date);
  check(date >= today, 'past_date');
  const values = [text(body?.title, 1, 120), text(body?.time, 0, 40), text(body?.venue, 0, 80)];
  if (body.kind === 'holiday') {
    const recorded = await db.query('SELECT 1 FROM attendance WHERE day = $1 LIMIT 1', [date]);
    check(recorded.rows.length === 0, 'attendance_exists');
  }
  const added = await db.query(
    `INSERT INTO notices (kind, day, title, time_text, venue, created_by) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT DO NOTHING RETURNING id`,
    [body.kind, date, ...values, teacherId]
  );
  check(added.rows.length === 1, 'holiday_exists');
  return { ok: true };
}

export async function noticeDelete(db: Db, body: any) {
  check(Number.isInteger(body?.id), 'bad_notice');
  await db.query('DELETE FROM notices WHERE id = $1', [body.id]);
  return { ok: true };
}
