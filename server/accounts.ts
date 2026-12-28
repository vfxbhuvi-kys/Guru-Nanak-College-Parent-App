/** Passwords, the HOD's account tools, and attendance that was not entered. */
import { hashPassword, tokenHash, verifyPassword } from './auth.js';
import { check, parseClass } from './check.js';
import type { Db } from './db.js';
import { COLLEGE_DATA } from '../src/data/collegeData.js';

/** When each period starts, college time. A period is missed one hour later. */
const PERIOD_STARTS = ['09:00', '10:00', '11:15', '12:15', '14:00'];
const LOOK_BACK_DAYS = 7;
const MIN_PASSWORD = 6;

function newPassword(value: unknown): string {
  check(typeof value === 'string' && value.length >= MIN_PASSWORD && value.length <= 200, 'weak_password');
  return value;
}

export async function changePassword(db: Db, body: any, user: any, token: string) {
  const old = String(body?.oldPassword ?? '');
  check(old.length <= 200 && verifyPassword(old, user.password_hash), 'wrong_password');
  const next = newPassword(body?.newPassword);
  check(next !== old, 'same_password');
  await db.query('UPDATE users SET password_hash = $2, must_change = false WHERE id = $1', [user.id, hashPassword(next)]);
  await db.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user.id, tokenHash(token)]);
  return { ok: true };
}

export async function accountList(db: Db, body: any) {
  const query = typeof body?.query === 'string' ? body.query.trim().toLowerCase() : '';
  const rows = (
    await db.query(
      `SELECT id, username, role, name_en, class_year, section FROM users
       WHERE $1 = '' OR position($1 in lower(username)) > 0 OR position($1 in lower(name_en)) > 0
       ORDER BY (role = 'student'), username LIMIT 50`,
      [query]
    )
  ).rows;
  const classes = (await db.query('SELECT teacher_id, class_year, section FROM teacher_classes ORDER BY 2, 3')).rows;
  return {
    accounts: rows.map((r) => ({
      id: r.id,
      username: r.username,
      role: r.role,
      name: r.name_en,
      year: r.class_year,
      section: r.section,
      classes: classes.filter((c) => c.teacher_id === r.id).map((c) => ({ year: c.class_year, section: c.section })),
    })),
  };
}

export async function resetPassword(db: Db, body: any, hodId: number) {
  check(Number.isInteger(body?.userId) && body.userId !== hodId, 'bad_account');
  const password = newPassword(body?.password);
  const changed = await db.query(
    `UPDATE users SET password_hash = $2, must_change = true, failed_count = 0, locked_until = NULL
     WHERE id = $1 RETURNING id`,
    [body.userId, hashPassword(password)]
  );
  check(changed.rows.length === 1, 'bad_account');
  await db.query('DELETE FROM sessions WHERE user_id = $1', [body.userId]);
  return { ok: true };
}

function parseClasses(value: unknown) {
  check(Array.isArray(value) && value.length <= 9, 'bad_class');
  return value.map(parseClass);
}

/** A class has one responsible teacher; giving it to another moves it. */
async function giveClasses(db: Db, teacherId: number, classes: Array<{ year: number; section: string }>, today: string) {
  await db.query(
    `DELETE FROM teacher_classes WHERE teacher_id = $1 AND NOT (class_year::text || section = ANY($2))`,
    [teacherId, classes.map((c) => `${c.year}${c.section}`)]
  );
  for (const c of classes) {
    await db.query(
      `INSERT INTO teacher_classes (class_year, section, teacher_id, since) VALUES ($1, $2, $3, $4)
       ON CONFLICT (class_year, section) DO UPDATE SET teacher_id = excluded.teacher_id, since = excluded.since
       WHERE teacher_classes.teacher_id <> excluded.teacher_id`,
      [c.year, c.section, teacherId, today]
    );
  }
}

export async function teacherAdd(db: Db, body: any, today: string) {
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  check(/^[a-z0-9._-]{3,30}$/.test(username), 'bad_username');
  check(name.length >= 1 && name.length <= 80, 'bad_text');
  const password = newPassword(body?.password);
  const classes = parseClasses(body?.classes);
  const taken = await db.query('SELECT 1 FROM users WHERE lower(username) = $1', [username]);
  check(taken.rows.length === 0, 'username_taken');
  const added = await db.query(
    `INSERT INTO users (username, password_hash, role, name_en, name_ta, must_change)
     VALUES ($1, $2, 'teacher', $3, $3, true) ON CONFLICT (username) DO NOTHING RETURNING id`,
    [username, hashPassword(password), name]
  );
  check(added.rows.length === 1, 'username_taken');
  await giveClasses(db, added.rows[0].id, classes, today);
  return { ok: true };
}

export async function teacherClasses(db: Db, body: any, today: string) {
  check(Number.isInteger(body?.userId), 'bad_account');
  const found = await db.query(`SELECT 1 FROM users WHERE id = $1 AND role = 'teacher'`, [body.userId]);
  check(found.rows.length === 1, 'bad_account');
  await giveClasses(db, body.userId, parseClasses(body?.classes), today);
  return { ok: true };
}

const shift = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** Periods with no attendance an hour after they began: a teacher's own classes, or all for the HOD. */
export async function missed(db: Db, user: any, today: string, now: Date) {
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(now);
  const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
  const due = PERIOD_STARTS.flatMap((start, i) => (minutes(clock) >= minutes(start) + 60 ? [i + 1] : []));

  const classes = (
    await db.query(
      `SELECT t.class_year, t.section, to_char(t.since, 'YYYY-MM-DD') AS since, u.name_en
       FROM teacher_classes t JOIN users u ON u.id = t.teacher_id
       WHERE ($1::int IS NULL OR t.teacher_id = $1)
         AND EXISTS (SELECT 1 FROM users s WHERE s.role = 'student' AND s.class_year = t.class_year AND s.section = t.section)
       ORDER BY t.class_year, t.section`,
      [user.role === 'hod' ? null : user.id]
    )
  ).rows;
  const first = shift(today, -LOOK_BACK_DAYS);
  const holidays = new Set(
    (await db.query(`SELECT to_char(day, 'YYYY-MM-DD') AS day FROM notices WHERE kind = 'holiday' AND day >= $1`, [first]))
      .rows.map((r) => r.day)
  );
  const saved = new Set(
    (
      await db.query(
        `SELECT DISTINCT u.class_year, u.section, to_char(a.day, 'YYYY-MM-DD') AS day, a.period
         FROM attendance a JOIN users u ON u.id = a.student_id WHERE a.day >= $1`,
        [first]
      )
    ).rows.map((r) => `${r.day}|${r.class_year}${r.section}|${r.period}`)
  );

  const result: Array<{ date: string; year: number; section: string; periods: number[]; teacher: string }> = [];
  for (let day = today; day >= first; day = shift(day, -1)) {
    if (new Date(`${day}T00:00:00Z`).getUTCDay() === 0 || COLLEGE_DATA.holidays[day] || holidays.has(day)) continue;
    for (const c of classes) {
      if (day < c.since) continue;
      const periods = (day === today ? due : [1, 2, 3, 4, 5]).filter(
        (p) => !saved.has(`${day}|${c.class_year}${c.section}|${p}`)
      );
      if (periods.length) result.push({ date: day, year: c.class_year, section: c.section, periods, teacher: c.name_en });
    }
  }
  return { missed: result };
}
