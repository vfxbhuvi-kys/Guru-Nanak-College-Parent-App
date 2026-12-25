import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { importStudents, parseStudents } from '../db/import-students.js';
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
  await db.query('DROP TABLE IF EXISTS alerts, arrears, feedback, marks, attendance, subjects, sessions, users CASCADE');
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

test('feedback from a parent and a teacher is seen by both', async () => {
  const id = (await classList(1, 'A')).students[0].id;
  assert.equal((await call('feedbackSend', { text: '  How is my child doing?  ', subject: 'BCA101' }, student)).status, 200);
  assert.equal((await call('feedbackSend', { studentId: id, text: 'Doing well.' }, teacher)).status, 200);

  const mine = (await call('feedbackList', {}, student)).body.messages;
  const theirs = (await call('feedbackList', { studentId: id }, teacher)).body.messages;
  assert.deepEqual(mine, theirs);
  assert.deepEqual(
    mine.map((m: any) => [m.from, m.text, m.subject]),
    [['student', 'How is my child doing?', 'BCA101'], ['teacher', 'Doing well.', null]]
  );

  const inbox = (await call('feedbackInbox', { year: 1, section: 'A' }, teacher)).body.students;
  assert.equal(inbox.length, 6);
  assert.equal(inbox[0].id, id);
  assert.equal(inbox[0].count, 2);
  assert.equal(inbox[0].awaitingReply, false);
});

test('a student sees only their own feedback thread', async () => {
  const other = (await login('26BCA002', 'stud-pass')).body.token;
  const firstId = (await classList(1, 'A')).students[0].id;
  assert.deepEqual((await call('feedbackList', { studentId: firstId }, other)).body.messages, []);
  // A studentId sent by a student is ignored: the message lands on their own thread.
  await call('feedbackSend', { studentId: firstId, text: 'Mine' }, other);
  assert.equal((await call('feedbackList', { studentId: firstId }, teacher)).body.messages.length, 2);
  assert.equal((await call('feedbackList', {}, other)).body.messages.length, 1);
  const inbox = (await call('feedbackInbox', { year: 1, section: 'A' }, teacher)).body.students;
  assert.equal(inbox[0].awaitingReply, true, 'unanswered threads come first');
  assert.equal((await call('feedbackInbox', { year: 1, section: 'A' }, other)).status, 403);
});

test('bad feedback is refused', async () => {
  for (const body of [{ text: '   ' }, { text: 'x'.repeat(1001) }, { text: 5 }, { text: 'hi', subject: 'BCA301' }]) {
    assert.equal((await call('feedbackSend', body, student)).status, 400, JSON.stringify(body).slice(0, 40));
  }
  assert.equal((await call('feedbackSend', { text: 'hi' }, teacher)).status, 400);
  assert.equal((await call('feedbackList', {}, 'junk')).status, 401);
});

test('CSV students are imported once, with register number as username', async () => {
  const csv = [
    ',"COLLEGE\nDATA LIST",,,', 'S.No,Registration No,Student Name,,',
    '1,2513141033001, TEST  ONE,,', '48,2513141033049,TEST TWO ,,', '94,2513141033099, TEST THREE,,', '49,2513141033050,TEST FOUR,,',
    '144,2513141033150,TEST WITHDRAWN,,', ',,,,',
  ].join('\r\n');
  const rows = parseStudents(csv);
  assert.deepEqual(rows.map((r) => [r.reg, r.name, r.section, r.rollNo]), [
    ['2513141033001', 'TEST ONE', 'A', 1],
    ['2513141033049', 'TEST TWO', 'A', 2],
    ['2513141033099', 'TEST THREE', 'C', 1],
    ['2513141033050', 'TEST FOUR', 'B', 1],
  ]);
  assert.equal(await importStudents(db, rows, '1234'), 4);
  const before = (await db.query('SELECT count(*) FROM users')).rows[0].count;
  assert.equal(await importStudents(db, rows, 'other'), 0);
  assert.equal((await db.query('SELECT count(*) FROM users')).rows[0].count, before);
  const res = await login('2513141033001', '1234');
  assert.equal(res.body.user.role, 'student');
  assert.equal((await call('portal', {}, res.body.token)).body.subjects.length, 5);
});

test('a student gets their own arrears and alerts, and can mark alerts read', async () => {
  const token = (await login('26BCA004', 'stud-pass')).body.token;
  const other = (await login('26BCA005', 'stud-pass')).body.token;
  const id = (await db.query(`SELECT id FROM users WHERE username = '26BCA004'`)).rows[0].id;
  await db.query(
    `INSERT INTO arrears (student_id, code, sem, name_en, name_ta, attempt, status, next_exam, note_en, note_ta)
     VALUES ($1, 'BCA103', 1, 'Programming in C', 'C', 2, 'active', '2027-04-12', 'Apply early', 'x')`,
    [id]
  );
  await db.query(
    `INSERT INTO alerts (student_id, kind, title_en, title_ta, body_en, body_ta, created_at)
     VALUES ($1, 'arrear', 'One', 'x', 'First', 'x', '2026-12-20T05:00:00Z'),
            ($1, 'result', 'Two', 'x', 'Second', 'x', '2026-12-23T05:00:00Z')`,
    [id]
  );

  const mine = (await call('portal', {}, token)).body;
  assert.deepEqual(
    mine.arrears.map((a: any) => [a.code, a.status, a.attempt, a.nextExamDate, a.subject.en]),
    [['BCA103', 'active', 2, '12 Apr 2027', 'Programming in C']]
  );
  assert.deepEqual(
    mine.initialAlerts.map((a: any) => [a.title.en, a.time, a.read, a.targetTab]),
    [['Two', '23 Dec', false, 'marks'], ['One', '20 Dec', false, 'backlogs']]
  );
  assert.deepEqual((await call('portal', {}, other)).body.initialAlerts, []);

  const firstId = mine.initialAlerts[0].id;
  const read = async () => (await call('portal', {}, token)).body.initialAlerts.map((a: any) => a.read);
  await call('alertsRead', { id: firstId }, other);
  assert.deepEqual(await read(), [false, false], 'cannot mark another student\'s alert');
  assert.equal((await call('alertsRead', { id: firstId }, token)).status, 200);
  assert.deepEqual(await read(), [true, false]);
  await call('alertsRead', {}, token);
  assert.deepEqual(await read(), [true, true]);
  assert.equal((await call('alertsRead', {}, teacher)).status, 403);
});
