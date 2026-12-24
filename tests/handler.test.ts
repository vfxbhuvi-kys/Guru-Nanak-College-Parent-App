import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { seedStatements } from '../db/seed.js';
import { hashPassword } from '../server/auth.js';
import { handle } from '../server/handler.js';

const db = new pg.Pool({
  connectionString: process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:5433/gnc_test',
});
const NOW = new Date('2026-12-24T06:00:00Z'); // Thu 24 Dec, IST
const call = (action: string, body: unknown = {}, token = '') => handle(db, action, body, token, NOW);
const login = (username: string, password: string) => call('login', { username, password });
let teacher = '';
let student = '';

before(async () => {
  await db.query('DROP TABLE IF EXISTS marks, attendance, subjects, sessions, users CASCADE');
  await db.query(readFileSync('db/schema.sql', 'utf8'));
  for (const sql of seedStatements(hashPassword('teach-pass'), hashPassword('stud-pass'))) await db.query(sql);
  teacher = (await login('teacher', 'teach-pass')).body.token;
  student = (await login('26bca001', 'stud-pass')).body.token;
});
after(() => db.end());

test('login needs the right password and reports the role', async () => {
  assert.equal((await login('teacher', 'nope')).status, 401);
  assert.equal((await login('26BCA001', '')).status, 401);
  assert.equal((await login('nobody', 'stud-pass')).status, 401);
  assert.equal((await login('26BCA002', 'stud-pass')).body.user.role, 'student');
});

test('ten wrong passwords lock the account', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login('26BCA010', 'bad')).status, 401);
  assert.equal((await login('26BCA010', 'stud-pass')).status, 429);
  const later = await handle(db, 'login', { username: '26BCA010', password: 'stud-pass' }, '', new Date(NOW.getTime() + 16 * 60_000));
  assert.equal(later.status, 200);
});

test('students and strangers cannot use teacher actions', async () => {
  for (const action of ['classList', 'saveAttendance', 'studentMarks', 'saveMarks']) {
    assert.equal((await call(action, {}, student)).status, 403, action);
    assert.equal((await call(action, {}, 'junk')).status, 401, action);
  }
  assert.equal((await call('portal', {}, teacher)).status, 403);
});

const classList = async (year: number, section: string, date = '2026-12-24') =>
  (await call('classList', { year, section, date }, teacher)).body;

test('every year and section has its own students', async () => {
  const seen = new Set<string>();
  for (const year of [1, 2, 3]) {
    for (const section of ['A', 'B', 'C']) {
      const { students } = await classList(year, section);
      assert.equal(students.length, 6);
      students.forEach((s: { reg: string }) => seen.add(s.reg));
    }
  }
  assert.equal(seen.size, 54);
});

test('saved attendance reaches that student only', async () => {
  const [first, second] = (await classList(1, 'A')).students;
  const res = await call('saveAttendance', {
    year: 1, section: 'A', date: '2026-12-23', periods: [1, 2],
    entries: [{ studentId: first.id, present: false }, { studentId: second.id, present: true }],
  }, teacher);
  assert.equal(res.status, 200);

  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.student.reg, '26BCA001');
  assert.deepEqual(mine.marked['2026-12-23'], [1, 2]);
  assert.deepEqual(mine.absentPeriods['2026-12-23'], [1, 2]);
  assert.deepEqual(mine.absent['2026-12'], [23]);
  assert.deepEqual(mine.subjects.map((s: { att: number[] }) => s.att), [[0, 1], [0, 1], [0, 0], [0, 0], [0, 0]]);

  const reloaded = (await classList(1, 'A', '2026-12-23')).students;
  assert.deepEqual(reloaded[0].periods, { 1: false, 2: false });
  assert.deepEqual(reloaded[2].periods, {});
});

test('bad attendance is refused and nothing is written', async () => {
  const outsider = (await classList(2, 'B')).students[0];
  const insider = (await classList(1, 'B')).students[0];
  const good = { year: 1, section: 'B', date: '2026-12-22', periods: [1], entries: [{ studentId: insider.id, present: true }] };
  for (const bad of [
    { date: '2026-12-26' }, // future
    { date: '2026-12-20' }, // Sunday
    { date: '2026-02-30' },
    { periods: [6] },
    { periods: [] },
    { entries: [{ studentId: outsider.id, present: true }] },
    { entries: [{ studentId: insider.id, present: 'yes' }] },
    { entries: [good.entries[0], good.entries[0]] },
  ]) {
    assert.equal((await call('saveAttendance', { ...good, ...bad }, teacher)).status, 400, JSON.stringify(bad));
  }
  assert.deepEqual((await classList(1, 'B', '2026-12-22')).students[0].periods, {});
});

test('unrecorded marks are reported as missing, not zero', async () => {
  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.subjects[0].missing, ['in', 'mo', 'un', 'sem']);
  assert.equal(mine.subjects[0].grade, '-');
  assert.deepEqual(mine.semesters, []);
  assert.equal(mine.classAvg.in, null);
});

test('saved marks reach the student; out of range is refused', async () => {
  const id = (await classList(1, 'A')).students[0].id;
  const { subjects } = (await call('studentMarks', { studentId: id }, teacher)).body;
  const marks = subjects.map((s: { code: string }) => ({ code: s.code, in: 40, mo: 80, un: 45, sem: 90 }));
  for (const bad of [{ in: 51 }, { mo: -1 }, { sem: 1.5 }, { un: 'x' }, { code: 'BCA301' }]) {
    const res = await call('saveMarks', { studentId: id, marks: [{ ...marks[0], ...bad }] }, teacher);
    assert.equal(res.status, 400, JSON.stringify(bad));
  }
  assert.equal((await call('saveMarks', { studentId: id, marks }, teacher)).status, 200);

  const mine = (await call('portal', {}, student)).body;
  assert.deepEqual(mine.subjects[0].in, [40, 50]);
  assert.deepEqual(mine.subjects[0].missing, []);
  assert.equal(mine.subjects[0].grade, 'O');
  assert.equal(mine.semesters[0].sgpa, 9);
  assert.equal(mine.classAvg.in, 80);

  marks[0] = { ...marks[0], sem: null };
  await call('saveMarks', { studentId: id, marks }, teacher);
  const cleared = (await call('portal', {}, student)).body;
  assert.deepEqual(cleared.subjects[0].missing, ['sem']);
  assert.deepEqual(cleared.semesters, []);
});

test('sign out ends the session; sessions expire', async () => {
  const token = (await login('26BCA003', 'stud-pass')).body.token;
  const month = new Date(NOW.getTime() + 31 * 86_400_000);
  assert.equal((await handle(db, 'me', {}, token, month)).status, 401);
  assert.equal((await call('me', {}, token)).status, 200);
  await call('logout', {}, token);
  assert.equal((await call('me', {}, token)).status, 401);
});
