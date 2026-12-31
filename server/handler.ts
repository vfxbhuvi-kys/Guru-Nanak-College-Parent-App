import * as accounts from './accounts.js';
import { COLLEGE_DATA } from '../src/data/collegeData.js';
import { newToken, tokenHash, verifyPassword } from './auth.js';
import { BadRequest, check, parseClass, parseDate } from './check.js';
import * as college from './college.js';
import { buildDataset, CATEGORIES } from './dataset.js';
import type { Db } from './db.js';
import { notifyAbsent, notifyFeedback } from './notices.js';
import { pushSubscribe, pushUnsubscribe, type Push } from './push.js';
import { visitList, visitSubmit } from './visit.js';

export interface Result {
  status: number;
  body: any;
}

const SESSION_DAYS = 30;
/** The admin account can change every other one, so its sign-in is short. */
const ADMIN_SESSION_DAYS = 0.5;
const MAX_FAILURES = 10;
const LOCK_MINUTES = 15;
const MAX_MESSAGE = 1000;

const fail = (status: number, error: string): Result => ({ status, body: { error } });
const ok = (body: unknown = { ok: true }): Result => ({ status: 200, body });

/** The college's calendar day, whatever timezone the server runs in. */
export const collegeDate = (now: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);

const publicUser = (u: any) => ({
  username: u.username,
  role: u.role,
  name: { en: u.name_en, ta: u.name_ta },
  mustChange: u.must_change,
});

async function login(db: Db, body: any, now: Date): Promise<Result> {
  const username = String(body?.username ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  if (!username || !password || password.length > 200) return fail(401, 'wrong_credentials');

  const user = (await db.query('SELECT * FROM users WHERE lower(username) = $1', [username])).rows[0];
  if (!user) return fail(401, 'wrong_credentials');
  if (user.locked_until && user.locked_until > now) return fail(429, 'locked');

  if (!verifyPassword(password, user.password_hash)) {
    await db.query(
      `UPDATE users SET
         locked_until = CASE WHEN failed_count + 1 >= $2 THEN $3::timestamptz END,
         failed_count = CASE WHEN failed_count + 1 >= $2 THEN 0 ELSE failed_count + 1 END
       WHERE id = $1`,
      [user.id, MAX_FAILURES, new Date(now.getTime() + LOCK_MINUTES * 60_000)]
    );
    return fail(401, 'wrong_credentials');
  }

  const token = newToken();
  await db.query('UPDATE users SET failed_count = 0, locked_until = NULL WHERE id = $1', [user.id]);
  await db.query('DELETE FROM sessions WHERE expires_at <= $1', [now]);
  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    tokenHash(token),
    user.id,
    new Date(now.getTime() + (user.role === 'hod' ? ADMIN_SESSION_DAYS : SESSION_DAYS) * 86_400_000),
  ]);
  return ok({ token, user: publicUser(user) });
}

async function isHoliday(db: Db, day: string) {
  if (new Date(`${day}T00:00:00Z`).getUTCDay() === 0 || COLLEGE_DATA.holidays[day]) return true;
  const found = await db.query(`SELECT 1 FROM notices WHERE day = $1 AND kind = 'holiday'`, [day]);
  return found.rows.length > 0;
}

/** A day attendance can be recorded for. */
async function parseDay(db: Db, value: unknown, now: Date): Promise<string> {
  const day = parseDate(value);
  check(day <= collegeDate(now), 'future_date');
  check(!(await isHoliday(db, day)), 'holiday');
  return day;
}

async function classList(db: Db, body: any, now: Date): Promise<Result> {
  const { year, section } = parseClass(body);
  // Without a date this is just the list of names.
  const day = body?.date ? await parseDay(db, body.date, now) : null;
  const students = (
    await db.query(
      `SELECT id, username, name_en, name_ta, roll_no FROM users
       WHERE role = 'student' AND class_year = $1 AND section = $2 ORDER BY roll_no, id`,
      [year, section]
    )
  ).rows;
  const rows = (
    await db.query('SELECT student_id, period, present FROM attendance WHERE day = $1 AND student_id = ANY($2)', [
      day,
      students.map((s) => s.id),
    ])
  ).rows;
  const overall = (
    await db.query(
      `SELECT student_id, round(100.0 * count(*) FILTER (WHERE present) / count(*))::int AS pct
       FROM attendance WHERE student_id = ANY($1) GROUP BY student_id`,
      [students.map((s) => s.id)]
    )
  ).rows;
  return ok({
    students: students.map((s) => ({
      id: s.id,
      reg: s.username,
      roll: s.roll_no,
      name: { en: s.name_en, ta: s.name_ta },
      overallPct: overall.find((o) => o.student_id === s.id)?.pct ?? null,
      periods: Object.fromEntries(rows.filter((r) => r.student_id === s.id).map((r) => [r.period, r.present])),
    })),
  });
}

async function saveAttendance(db: Db, body: any, teacherId: number, now: Date, push?: Push): Promise<Result> {
  const { year, section } = parseClass(body);
  const day = await parseDay(db, body?.date, now);
  const periods: unknown = body?.periods;
  check(
    Array.isArray(periods) && periods.length > 0 && new Set(periods).size === periods.length &&
      periods.every((p) => [1, 2, 3, 4, 5].includes(p)),
    'bad_period'
  );
  const entries: any = body?.entries;
  check(
    Array.isArray(entries) && entries.length > 0 &&
      entries.every((e) => Number.isInteger(e?.studentId) && typeof e?.present === 'boolean'),
    'bad_entries'
  );
  const ids: number[] = entries.map((e: any) => e.studentId);
  check(new Set(ids).size === ids.length, 'bad_entries');
  const members = await db.query(
    `SELECT id FROM users WHERE role = 'student' AND class_year = $1 AND section = $2 AND id = ANY($3)`,
    [year, section, ids]
  );
  check(members.rows.length === ids.length, 'not_in_class');

  // Noted before saving, so saving the same absence again stays quiet.
  const known = (
    await db.query(
      'SELECT student_id, period FROM attendance WHERE day = $1 AND student_id = ANY($2) AND NOT present',
      [day, ids]
    )
  ).rows;
  const newlyAbsent = new Map<number, number[]>();
  for (const e of entries) {
    if (e.present) continue;
    const fresh = (periods as number[]).filter(
      (p) => !known.some((k) => k.student_id === e.studentId && k.period === p)
    );
    if (fresh.length) newlyAbsent.set(e.studentId, fresh);
  }

  // One statement, so a save is all or nothing.
  await db.query(
    `INSERT INTO attendance (student_id, day, period, present, marked_by)
     SELECT e.student_id, $1::date, p.period, e.present, $2
     FROM unnest($3::int[], $4::boolean[]) AS e(student_id, present)
     CROSS JOIN unnest($5::int[]) AS p(period)
     ON CONFLICT (student_id, day, period) DO UPDATE SET present = excluded.present, marked_by = excluded.marked_by`,
    [day, teacherId, ids, entries.map((e: any) => e.present), periods]
  );
  await notifyAbsent(db, push, day, newlyAbsent, now);
  return ok();
}

async function findStudent(db: Db, id: unknown) {
  check(Number.isInteger(id), 'bad_student');
  const student = (await db.query(`SELECT * FROM users WHERE id = $1 AND role = 'student'`, [id])).rows[0];
  check(student, 'bad_student');
  return student;
}

async function studentMarks(db: Db, body: any): Promise<Result> {
  const student = await findStudent(db, body?.studentId);
  const rows = (
    await db.query(
      `SELECT s.code, s.en, s.ta, m.internal, m.model, m.unit, m.sem FROM subjects s
       LEFT JOIN marks m ON m.subject_code = s.code AND m.student_id = $1
       WHERE s.class_year = $2 ORDER BY s.position`,
      [student.id, student.class_year]
    )
  ).rows;
  return ok({
    subjects: rows.map((r) => ({
      code: r.code, en: r.en, ta: r.ta, in: r.internal, mo: r.model, un: r.unit, sem: r.sem,
    })),
  });
}

async function saveMarks(db: Db, body: any): Promise<Result> {
  const student = await findStudent(db, body?.studentId);
  const marks: any = body?.marks;
  check(Array.isArray(marks) && marks.length > 0, 'bad_marks');
  const subjects = (await db.query('SELECT code FROM subjects WHERE class_year = $1', [student.class_year])).rows;
  const codes: string[] = marks.map((m: any) => m?.code);
  check(
    new Set(codes).size === codes.length && codes.every((c) => subjects.some((s) => s.code === c)),
    'bad_subject'
  );
  for (const m of marks) {
    for (const { key, max } of CATEGORIES) {
      check(m[key] === null || (Number.isInteger(m[key]) && m[key] >= 0 && m[key] <= max), 'bad_mark');
    }
  }
  await db.query(
    `INSERT INTO marks (student_id, subject_code, internal, model, unit, sem)
     SELECT $1, * FROM unnest($2::text[], $3::int[], $4::int[], $5::int[], $6::int[])
     ON CONFLICT (student_id, subject_code) DO UPDATE
     SET internal = excluded.internal, model = excluded.model, unit = excluded.unit, sem = excluded.sem`,
    [student.id, codes, ...CATEGORIES.map(({ key }) => marks.map((m: any) => m[key]))]
  );
  return ok();
}

/** One alert when an id is given, otherwise all of this student's alerts. */
async function alertsRead(db: Db, body: any, studentId: number): Promise<Result> {
  const id = body?.id === undefined ? null : Number(body.id);
  check(id === null || Number.isInteger(id), 'bad_alert');
  await db.query('UPDATE alerts SET is_read = true WHERE student_id = $1 AND ($2::int IS NULL OR id = $2)', [
    studentId,
    id,
  ]);
  return ok();
}

/** Students have one thread, their own; a teacher says whose. */
const threadOf = async (db: Db, body: any, user: any) =>
  user.role === 'student' ? user : await findStudent(db, body?.studentId);

async function feedbackList(db: Db, body: any, user: any): Promise<Result> {
  const student = await threadOf(db, body, user);
  const rows = (
    await db.query(
      `SELECT f.id, f.body, f.subject_code, f.created_at, u.role, u.name_en, u.name_ta
       FROM feedback f JOIN users u ON u.id = f.author_id
       WHERE f.student_id = $1 ORDER BY f.id`,
      [student.id]
    )
  ).rows;
  return ok({
    messages: rows.map((r) => ({
      id: r.id,
      from: r.role,
      name: { en: r.name_en, ta: r.name_ta },
      subject: r.subject_code,
      text: r.body,
      at: r.created_at,
    })),
  });
}

async function feedbackSend(db: Db, body: any, user: any, now: Date, push?: Push): Promise<Result> {
  const student = await threadOf(db, body, user);
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  check(text.length > 0 && text.length <= MAX_MESSAGE, 'bad_message');
  const subject: unknown = body?.subject ?? null;
  if (subject !== null) {
    const found = await db.query('SELECT 1 FROM subjects WHERE code = $1 AND class_year = $2', [
      subject,
      student.class_year,
    ]);
    check(found.rows.length === 1, 'bad_subject');
  }
  await db.query(
    'INSERT INTO feedback (student_id, author_id, subject_code, body, created_at) VALUES ($1, $2, $3, $4, $5)',
    [student.id, user.id, subject, text, now]
  );
  await notifyFeedback(db, push, user, student, now);
  return ok();
}

/** A class for the teacher: threads waiting for a reply first, then the latest. */
async function feedbackInbox(db: Db, body: any): Promise<Result> {
  const { year, section } = parseClass(body);
  const rows = (
    await db.query(
      `SELECT u.id, u.username, u.roll_no, u.name_en, u.name_ta,
              count(f.id)::int AS count, coalesce(a.role = 'student', false) AS awaiting
       FROM users u
       LEFT JOIN feedback f ON f.student_id = u.id
       LEFT JOIN LATERAL (SELECT max(id) AS id FROM feedback WHERE student_id = u.id) last ON true
       LEFT JOIN feedback l ON l.id = last.id
       LEFT JOIN users a ON a.id = l.author_id
       WHERE u.role = 'student' AND u.class_year = $1 AND u.section = $2
       GROUP BY u.id, a.role, last.id
       ORDER BY awaiting DESC, last.id DESC NULLS LAST, u.roll_no, u.id`,
      [year, section]
    )
  ).rows;
  return ok({
    students: rows.map((r) => ({
      id: r.id,
      reg: r.username,
      roll: r.roll_no,
      name: { en: r.name_en, ta: r.name_ta },
      count: r.count,
      awaitingReply: r.awaiting,
    })),
  });
}

export async function handle(
  db: Db,
  action: string,
  body: unknown,
  token: string,
  now: Date = new Date(),
  push?: Push
): Promise<Result> {
  try {
    if (action === 'login') return await login(db, body, now);
    if (action === 'visitSubmit') return ok(await visitSubmit(db, body, now));

    const user = (
      await db.query(
        `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > $2`,
        [tokenHash(token), now]
      )
    ).rows[0];
    if (!user) return fail(401, 'signed_out');

    if (action === 'me') return ok({ user: publicUser(user) });
    if (action === 'logout') {
      await db.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(token)]);
      return ok();
    }
    if (action === 'changePassword') return ok(await accounts.changePassword(db, body, user, token));
    // A known or temporary password opens nothing until it is replaced.
    if (user.must_change) return fail(403, 'change_password');
    if (action === 'pushKey') return ok({ key: push?.publicKey ?? null });
    if (action === 'pushSubscribe') return ok(await pushSubscribe(db, body, tokenHash(token)));
    if (action === 'pushUnsubscribe') return ok(await pushUnsubscribe(db, body, user.id));
    if (action === 'portal') {
      if (user.role !== 'student') return fail(403, 'not_allowed');
      return ok(await buildDataset(db, user.id, collegeDate(now)));
    }

    if (action === 'alertsRead') {
      if (user.role !== 'student') return fail(403, 'not_allowed');
      return await alertsRead(db, body, user.id);
    }
    if (action === 'feedbackList') return await feedbackList(db, body, user);
    if (action === 'feedbackSend') return await feedbackSend(db, body, user, now, push);

    if (user.role !== 'teacher' && user.role !== 'hod') return fail(403, 'not_allowed');
    if (action === 'visitList') {
      if (user.role !== 'hod') return fail(403, 'not_allowed');
      return ok(await visitList(db, body));
    }
    if (action === 'missed') return ok(await accounts.missed(db, user, collegeDate(now), now));
    if (['accountList', 'resetPassword', 'teacherAdd', 'teacherClasses'].includes(action)) {
      if (user.role !== 'hod') return fail(403, 'not_allowed');
      if (action === 'accountList') return ok(await accounts.accountList(db, body));
      if (action === 'resetPassword') return ok(await accounts.resetPassword(db, body, user.id));
      if (action === 'teacherAdd') return ok(await accounts.teacherAdd(db, body, collegeDate(now)));
      return ok(await accounts.teacherClasses(db, body, collegeDate(now)));
    }
    if (action === 'feedbackInbox') return await feedbackInbox(db, body);
    if (action === 'classList') return await classList(db, body, now);
    if (action === 'saveAttendance') return await saveAttendance(db, body, user.id, now, push);
    if (action === 'studentMarks') return await studentMarks(db, body);
    if (action === 'saveMarks') return await saveMarks(db, body);
    const today = collegeDate(now);
    if (action === 'classMarks') return ok(await college.classMarks(db, body));
    if (action === 'saveClassMarks') return ok(await college.saveClassMarks(db, body));
    if (action === 'report') return ok(await college.report(db, body));
    if (action === 'examList') return ok(await college.examList(db, body, today));
    if (action === 'examAdd') return ok(await college.examAdd(db, body, today));
    if (action === 'examDelete') return ok(await college.examDelete(db, body));
    if (action === 'noticeList') return ok(await college.noticeList(db, today));
    if (action === 'noticeAdd') return ok(await college.noticeAdd(db, body, user.id, today));
    if (action === 'noticeDelete') return ok(await college.noticeDelete(db, body));
    return fail(404, 'unknown_action');
  } catch (error) {
    if (error instanceof BadRequest) return fail(400, error.message);
    throw error;
  }
}
